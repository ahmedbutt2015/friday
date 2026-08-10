export interface TranscriptSegment {
  id: string
  text: string
  timestamp: number
}

export interface VisualContext {
  id: string
  dataUrl: string
  description: string
  timestamp: number
}

export interface Session {
  id: string
  startTime: number
  endTime?: number
  segments: TranscriptSegment[]
  visuals: VisualContext[]
  summary?: string
  actionItems?: string[]
}

export type SessionState = 'idle' | 'recording' | 'processing' | 'ended'

export interface FridayAPI {
  startCapture: (intervalMs?: number) => Promise<{ ok: boolean; error?: string }>
  stopCapture: () => Promise<{ ok: boolean }>
  onScreenshot: (cb: (data: { dataUrl: string; timestamp: number }) => void) => () => void
}

declare global {
  interface Window {
    friday: FridayAPI
  }
}
