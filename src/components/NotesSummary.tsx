import type { Session } from '../types'

interface Props {
  session: Session
}

export function NotesSummary({ session }: Props) {
  const durationMs = session.endTime ? session.endTime - session.startTime : 0
  const durationMin = Math.floor(durationMs / 60000)
  const durationSec = Math.floor((durationMs % 60000) / 1000)
  const durationStr = durationMin > 0 ? `${durationMin}m ${durationSec}s` : `${durationSec}s`

  return (
    <div className="px-4 py-2 flex flex-col gap-4">
      <div className="text-xs text-zinc-500 font-medium uppercase tracking-widest">
        {new Date(session.startTime).toLocaleDateString()} · {durationStr}
      </div>

      {session.summary && (
        <div>
          <h2 className="text-xs font-semibold text-amber-400 uppercase tracking-widest mb-2">Summary</h2>
          <div className="text-sm text-zinc-300 leading-relaxed whitespace-pre-line">
            {session.summary}
          </div>
        </div>
      )}

      {session.actionItems && session.actionItems.length > 0 && (
        <div>
          <h2 className="text-xs font-semibold text-amber-400 uppercase tracking-widest mb-2">Action Items</h2>
          <ul className="flex flex-col gap-1">
            {session.actionItems.map((item, i) => (
              <li key={i} className="flex gap-2 text-sm text-zinc-300">
                <span className="text-amber-500 mt-0.5">◻</span>
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {session.visuals.length > 0 && (
        <div>
          <h2 className="text-xs font-semibold text-amber-400 uppercase tracking-widest mb-2">Screen Context</h2>
          <div className="flex flex-col gap-2">
            {session.visuals.map(v => (
              <div key={v.id} className="rounded-xl bg-zinc-900 border border-zinc-800 overflow-hidden">
                <img src={v.dataUrl} alt="Screen" className="w-full object-cover max-h-24" />
                <p className="text-xs text-zinc-400 p-2 leading-relaxed">{v.description}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {session.segments.length > 0 && (
        <div>
          <h2 className="text-xs font-semibold text-amber-400 uppercase tracking-widest mb-2">Full Transcript</h2>
          <div className="flex flex-col gap-2">
            {session.segments.map(s => (
              <div key={s.id} className="flex gap-2">
                <span className="text-zinc-600 text-xs mt-0.5 font-mono flex-shrink-0">
                  {new Date(s.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </span>
                <p className="text-sm text-zinc-400 leading-relaxed">{s.text}</p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
