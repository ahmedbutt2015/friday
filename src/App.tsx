import { useState, useEffect, useRef, useCallback } from 'react'
import type { Session, SessionState, TranscriptSegment, VisualContext } from './types'
import { transcribeChunk } from './services/transcription'
import { analyzeScreenshot, generateNotes } from './services/vision'
import { sessionToMarkdown, downloadMarkdown } from './services/export'
import { RecordingControls } from './components/RecordingControls'
import { TranscriptFeed } from './components/TranscriptFeed'
import { NotesSummary } from './components/NotesSummary'

const CHUNK_INTERVAL_MS = 30_000
const CAPTURE_INTERVAL_MS = 20_000

export default function App() {
  const [state, setState] = useState<SessionState>('idle')
  const [session, setSession] = useState<Session | null>(null)
  const [elapsed, setElapsed] = useState(0)

  const mediaRecorderRef = useRef<MediaRecorder | null>(null)
  const audioStreamRef = useRef<MediaStream | null>(null)
  const chunkTimerRef = useRef<ReturnType<typeof setInterval> | null>(null)
  const clockRef = useRef<ReturnType<typeof setInterval> | null>(null)
  const audioChunksRef = useRef<Blob[]>([])
  const unsubScreenshotRef = useRef<(() => void) | null>(null)

  const addSegment = useCallback((segment: TranscriptSegment) => {
    setSession(prev => prev ? { ...prev, segments: [...prev.segments, segment] } : prev)
  }, [])

  const addVisual = useCallback((visual: VisualContext) => {
    setSession(prev => prev ? { ...prev, visuals: [...prev.visuals, visual] } : prev)
  }, [])

  const flushAudioChunk = useCallback(async () => {
    if (audioChunksRef.current.length === 0) return
    const chunks = [...audioChunksRef.current]
    audioChunksRef.current = []
    const blob = new Blob(chunks, { type: 'audio/webm' })
    if (blob.size < 1000) return
    try {
      const text = await transcribeChunk(blob)
      if (text.trim()) {
        addSegment({ id: crypto.randomUUID(), text: text.trim(), timestamp: Date.now() })
      }
    } catch (e) {
      console.error('Transcription error:', e)
    }
  }, [addSegment])

  const handleScreenshot = useCallback(async (data: { dataUrl: string; timestamp: number }) => {
    try {
      const description = await analyzeScreenshot(data.dataUrl)
      addVisual({ id: crypto.randomUUID(), dataUrl: data.dataUrl, description, timestamp: data.timestamp })
    } catch (e) {
      console.error('Vision error:', e)
    }
  }, [addVisual])

  const startMeeting = useCallback(async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      audioStreamRef.current = stream

      const recorder = new MediaRecorder(stream, { mimeType: 'audio/webm' })
      recorder.ondataavailable = e => { if (e.data.size > 0) audioChunksRef.current.push(e.data) }
      recorder.start()
      mediaRecorderRef.current = recorder

      chunkTimerRef.current = setInterval(() => {
        recorder.requestData()
        setTimeout(flushAudioChunk, 500)
      }, CHUNK_INTERVAL_MS)

      const newSession: Session = {
        id: crypto.randomUUID(),
        startTime: Date.now(),
        segments: [],
        visuals: [],
      }
      setSession(newSession)
      setElapsed(0)
      clockRef.current = setInterval(() => setElapsed(e => e + 1), 1000)

      if (window.friday) {
        await window.friday.startCapture(CAPTURE_INTERVAL_MS)
        unsubScreenshotRef.current = window.friday.onScreenshot(handleScreenshot)
      }

      setState('recording')
    } catch (e) {
      console.error('Failed to start:', e)
      alert('Could not access microphone. Please grant permission and try again.')
    }
  }, [flushAudioChunk, handleScreenshot])

  const stopMeeting = useCallback(async () => {
    setState('processing')

    if (chunkTimerRef.current) { clearInterval(chunkTimerRef.current); chunkTimerRef.current = null }
    if (clockRef.current) { clearInterval(clockRef.current); clockRef.current = null }
    if (unsubScreenshotRef.current) { unsubScreenshotRef.current(); unsubScreenshotRef.current = null }
    if (window.friday) await window.friday.stopCapture()

    mediaRecorderRef.current?.requestData()
    await new Promise(r => setTimeout(r, 600))
    await flushAudioChunk()
    mediaRecorderRef.current?.stop()
    audioStreamRef.current?.getTracks().forEach(t => t.stop())

    setSession(prev => {
      if (!prev) return prev
      const updated = { ...prev, endTime: Date.now() }
      generateNotes(updated.segments, updated.visuals)
        .then(({ summary, actionItems }) => {
          setSession(s => s ? { ...s, summary, actionItems } : s)
          setState('ended')
        })
        .catch(e => {
          console.error('Notes generation failed:', e)
          setState('ended')
        })
      return updated
    })
  }, [flushAudioChunk])

  const exportNotes = useCallback(() => {
    if (!session) return
    const md = sessionToMarkdown(session)
    const date = new Date(session.startTime).toISOString().split('T')[0]
    downloadMarkdown(md, `friday-${date}.md`)
  }, [session])

  const reset = useCallback(() => {
    setSession(null)
    setState('idle')
    setElapsed(0)
  }, [])

  useEffect(() => {
    return () => {
      if (chunkTimerRef.current) clearInterval(chunkTimerRef.current)
      if (clockRef.current) clearInterval(clockRef.current)
      if (unsubScreenshotRef.current) unsubScreenshotRef.current()
      mediaRecorderRef.current?.stop()
      audioStreamRef.current?.getTracks().forEach(t => t.stop())
    }
  }, [])

  return (
    <div className="flex flex-col h-screen bg-zinc-950 text-zinc-100">
      <div className="drag-region h-8 flex items-center px-4 flex-shrink-0">
        <span className="text-xs text-zinc-600 font-medium tracking-widest uppercase no-drag">
          Friday
        </span>
      </div>

      <RecordingControls
        state={state}
        elapsed={elapsed}
        onStart={startMeeting}
        onStop={stopMeeting}
        onExport={exportNotes}
        onReset={reset}
      />

      <div className="flex-1 overflow-y-auto min-h-0">
        {(state === 'recording' || state === 'processing') && session && (
          <TranscriptFeed session={session} />
        )}
        {state === 'ended' && session && (
          <NotesSummary session={session} />
        )}
        {state === 'idle' && (
          <div className="flex flex-col items-center justify-center h-full gap-3 text-zinc-600">
            <div className="text-4xl select-none">◉</div>
            <p className="text-sm">Ready when you are.</p>
          </div>
        )}
      </div>
    </div>
  )
}
