import { useEffect, useRef } from 'react'
import type { Session } from '../types'

interface Props {
  session: Session
}

export function TranscriptFeed({ session }: Props) {
  const bottomRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [session.segments.length, session.visuals.length])

  const events = [
    ...session.segments.map(s => ({ type: 'segment' as const, ...s })),
    ...session.visuals.map(v => ({ type: 'visual' as const, ...v })),
  ].sort((a, b) => a.timestamp - b.timestamp)

  if (events.length === 0) {
    return (
      <div className="px-4 py-6 text-center text-zinc-600 text-sm">Listening…</div>
    )
  }

  return (
    <div className="px-4 py-2 flex flex-col gap-3">
      {events.map(event => (
        <div key={event.id}>
          {event.type === 'segment' ? (
            <div className="flex gap-2">
              <span className="text-zinc-600 text-xs mt-0.5 flex-shrink-0 font-mono">
                {new Date(event.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
              </span>
              <p className="text-sm text-zinc-200 leading-relaxed">{event.text}</p>
            </div>
          ) : (
            <div className="rounded-xl bg-zinc-900 border border-zinc-800 overflow-hidden">
              <img src={event.dataUrl} alt="Screen capture" className="w-full object-cover max-h-32" />
              <p className="text-xs text-zinc-400 p-2 leading-relaxed">{event.description}</p>
            </div>
          )}
        </div>
      ))}
      <div ref={bottomRef} />
    </div>
  )
}
