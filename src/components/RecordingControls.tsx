import type { SessionState } from '../types'

interface Props {
  state: SessionState
  elapsed: number
  onStart: () => void
  onStop: () => void
  onExport: () => void
  onReset: () => void
}

function formatTime(seconds: number) {
  const m = Math.floor(seconds / 60).toString().padStart(2, '0')
  const s = (seconds % 60).toString().padStart(2, '0')
  return `${m}:${s}`
}

export function RecordingControls({ state, elapsed, onStart, onStop, onExport, onReset }: Props) {
  return (
    <div className="px-4 pb-4 flex-shrink-0 no-drag">
      {state === 'idle' && (
        <button
          onClick={onStart}
          className="w-full py-3 rounded-xl bg-amber-500 hover:bg-amber-400 text-zinc-950 font-semibold text-sm transition-colors"
        >
          Start Meeting
        </button>
      )}

      {state === 'recording' && (
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2 flex-1">
            <span className="w-2 h-2 rounded-full bg-red-500 animate-pulse" />
            <span className="text-sm font-mono text-zinc-300">{formatTime(elapsed)}</span>
          </div>
          <button
            onClick={onStop}
            className="px-4 py-2 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-zinc-300 text-sm font-medium transition-colors"
          >
            End Meeting
          </button>
        </div>
      )}

      {state === 'processing' && (
        <div className="flex items-center gap-2 py-2">
          <span className="w-2 h-2 rounded-full bg-amber-400 animate-pulse" />
          <span className="text-sm text-zinc-400">Generating notes…</span>
        </div>
      )}

      {state === 'ended' && (
        <div className="flex gap-2">
          <button
            onClick={onExport}
            className="flex-1 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-zinc-950 font-semibold text-sm transition-colors"
          >
            Export Markdown
          </button>
          <button
            onClick={onReset}
            className="px-4 py-2 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-zinc-400 text-sm transition-colors"
          >
            New
          </button>
        </div>
      )}
    </div>
  )
}
