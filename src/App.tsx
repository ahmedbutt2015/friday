import { useState, useEffect, useRef, useCallback } from 'react'
import type { Session, SessionState, TranscriptSegment, VisualContext } from './types'
import { transcribeChunk } from './services/transcription'
import { analyzeScreenshot, generateNotes } from './services/vision'
import { sessionToMarkdown, downloadMarkdown } from './services/export'
import { RecordingControls } from './components/RecordingControls'
import { TranscriptFeed } from './components/TranscriptFeed'
import { NotesSummary } from './components/NotesSummary'

const CHUNK_DURATION_MS = 30_000
const CAPTURE_INTERVAL_MS = 20_000

function getSupportedMimeType(): string {
  const candidates = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4', 'audio/ogg']
  return candidates.find(t => MediaRecorder.isTypeSupported(t)) ?? ''
}

export default function App() {
  const [state, setState] = useState<SessionState>('idle')
  const [session, setSession] = useState<Session | null>(null)
  const [elapsed, setElapsed] = useState(0)
  const [error, setError] = useState<string | null>(null)

  // Use a ref to track the latest session so stopMeeting can read it without stale closure
  const sessionRef = useRef<Session | null>(null)
  const recordingRef = useRef(false)
  const streamRef = useRef<MediaStream | null>(null)
  const stopChunkRef = useRef<(() => void) | null>(null)
  const clockRef = useRef<ReturnType<typeof setInterval> | null>(null)
  const unsubScreenshotRef = useRef<(() => void) | null>(null)

  const addSegment = useCallback((segment: TranscriptSegment) => {
    setSession(prev => {
      const updated = prev ? { ...prev, segments: [...prev.segments, segment] } : prev
      sessionRef.current = updated
      return updated
    })
  }, [])

  const addVisual = useCallback((visual: VisualContext) => {
    setSession(prev => {
      const updated = prev ? { ...prev, visuals: [...prev.visuals, visual] } : prev
      sessionRef.current = updated
      return updated
    })
  }, [])

  const handleScreenshot = useCallback(async (data: { dataUrl: string; timestamp: number }) => {
    try {
      const description = await analyzeScreenshot(data.dataUrl)
      addVisual({ id: crypto.randomUUID(), dataUrl: data.dataUrl, description, timestamp: data.timestamp })
    } catch (e) {
      console.error('Vision error:', e)
    }
  }, [addVisual])

  // Records exactly one chunk using its own MediaRecorder so the blob is a valid standalone audio file.
  // Each new MediaRecorder includes the full WebM EBML header, making it decodable by Whisper.
  const recordOneChunk = useCallback((stream: MediaStream): Promise<Blob | null> => {
    return new Promise(resolve => {
      const mimeType = getSupportedMimeType()
      const chunks: Blob[] = []
      let recorder: MediaRecorder

      try {
        recorder = new MediaRecorder(stream, mimeType ? { mimeType } : undefined)
      } catch {
        resolve(null)
        return
      }

      recorder.ondataavailable = e => { if (e.data.size > 0) chunks.push(e.data) }
      recorder.onstop = () => {
        const blob = new Blob(chunks, { type: mimeType || 'audio/webm' })
        resolve(blob.size > 500 ? blob : null)
      }

      recorder.start()

      const timer = setTimeout(() => recorder.state === 'recording' && recorder.stop(), CHUNK_DURATION_MS)
      // Allow force-stop when the user ends the meeting early
      stopChunkRef.current = () => { clearTimeout(timer); if (recorder.state === 'recording') recorder.stop() }
    })
  }, [])

  // Loop: record chunk → transcribe → record next chunk, until recordingRef is false
  const chunkLoop = useCallback(async (stream: MediaStream) => {
    while (recordingRef.current) {
      const blob = await recordOneChunk(stream)
      if (blob) {
        transcribeChunk(blob)
          .then(text => {
            if (text?.trim()) addSegment({ id: crypto.randomUUID(), text: text.trim(), timestamp: Date.now() })
          })
          .catch(e => console.error('Transcription error:', e))
      }
    }
  }, [recordOneChunk, addSegment])

  const startMeeting = useCallback(async () => {
    setError(null)

    if (!import.meta.env.VITE_OPENAI_API_KEY || !import.meta.env.VITE_ANTHROPIC_API_KEY) {
      setError('API keys missing — copy .env.example to .env and add your keys, then restart.')
      return
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      streamRef.current = stream
      recordingRef.current = true

      const newSession: Session = { id: crypto.randomUUID(), startTime: Date.now(), segments: [], visuals: [] }
      sessionRef.current = newSession
      setSession(newSession)
      setElapsed(0)
      clockRef.current = setInterval(() => setElapsed(e => e + 1), 1000)

      if (window.friday) {
        await window.friday.startCapture(CAPTURE_INTERVAL_MS)
        unsubScreenshotRef.current = window.friday.onScreenshot(handleScreenshot)
      }

      setState('recording')
      chunkLoop(stream) // fire and forget — loop runs until recordingRef = false
    } catch (e) {
      console.error('Failed to start:', e)
      setError('Could not access microphone. Check system permissions and try again.')
    }
  }, [chunkLoop, handleScreenshot])

  const stopMeeting = useCallback(async () => {
    recordingRef.current = false
    setState('processing')

    if (clockRef.current) { clearInterval(clockRef.current); clockRef.current = null }
    if (unsubScreenshotRef.current) { unsubScreenshotRef.current(); unsubScreenshotRef.current = null }
    if (window.friday) await window.friday.stopCapture()

    // Force the current chunk to stop and give it a moment to finish transcribing
    stopChunkRef.current?.()
    await new Promise(r => setTimeout(r, 800))

    streamRef.current?.getTracks().forEach(t => t.stop())
    streamRef.current = null

    const endTime = Date.now()
    const snap = sessionRef.current
    setSession(prev => prev ? { ...prev, endTime } : prev)

    generateNotes(snap?.segments ?? [], snap?.visuals ?? [])
      .then(({ summary, actionItems }) => {
        setSession(s => s ? { ...s, summary, actionItems } : s)
        setState('ended')
      })
      .catch(e => {
        console.error('Notes generation failed:', e)
        setState('ended')
      })
  }, [])

  const exportNotes = useCallback(() => {
    if (!session) return
    const md = sessionToMarkdown(session)
    const date = new Date(session.startTime).toISOString().split('T')[0]
    downloadMarkdown(md, `friday-${date}.md`)
  }, [session])

  const reset = useCallback(() => {
    setSession(null)
    sessionRef.current = null
    setState('idle')
    setElapsed(0)
    setError(null)
  }, [])

  useEffect(() => {
    return () => {
      recordingRef.current = false
      if (clockRef.current) clearInterval(clockRef.current)
      if (unsubScreenshotRef.current) unsubScreenshotRef.current()
      stopChunkRef.current?.()
      streamRef.current?.getTracks().forEach(t => t.stop())
    }
  }, [])

  return (
    <div className="flex flex-col h-screen bg-zinc-950 text-zinc-100">
      <div className="drag-region h-8 flex items-center px-4 flex-shrink-0">
        <span className="text-xs text-zinc-600 font-medium tracking-widest uppercase no-drag">Friday</span>
      </div>

      {error && (
        <div className="mx-4 mb-2 px-3 py-2 rounded-lg bg-red-950 border border-red-800 text-red-300 text-xs leading-relaxed no-drag">
          {error}
        </div>
      )}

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
