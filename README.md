# Friday

> AI-powered meeting notes that capture what was *said* **and** what was *on screen*.

[![TypeScript](https://img.shields.io/badge/TypeScript-5.4-3178c6?style=flat-square&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Electron](https://img.shields.io/badge/Electron-31-47848f?style=flat-square&logo=electron&logoColor=white)](https://www.electronjs.org/)
[![React](https://img.shields.io/badge/React-18-61dafb?style=flat-square&logo=react&logoColor=black)](https://react.dev/)
[![Vite](https://img.shields.io/badge/Vite-5-646cff?style=flat-square&logo=vite&logoColor=white)](https://vitejs.dev/)

Named after **F.R.I.D.A.Y.** — Tony Stark's AI assistant. Always watching, always listening, always two steps ahead.

---

## The Problem

Every meeting note tool today — Otter.ai, Fireflies, tl;dv — only captures audio. When someone shares their screen (a dashboard, a code review, a Figma file, a spreadsheet), that visual context disappears completely from the record. Notes say *"John walked through the Q3 numbers"* with no trace of what those numbers actually were.

Friday fixes that.

---

## How It Works

Friday runs as a small floating panel alongside any meeting (Zoom, Google Meet, Teams, in-person). It captures both streams in real time:

```
Microphone audio  →  OpenAI Whisper  →  Timestamped transcript
Screen (20s intervals)  →  Claude Vision  →  Visual descriptions
                                    ↓
                         Merged, structured notes
                         Summary + Action Items
                         Export to Markdown
```

At the end of the meeting, Claude generates a summary and extracts action items from the combined transcript and screen context — so your notes include what was discussed *and* what was actually on screen when it was discussed.

---

## Features

### MVP (current)
- One-click recording — start/stop from a minimal floating panel
- Live audio transcription via OpenAI Whisper (30s chunks)
- Automatic screenshot capture every 20 seconds via Electron's `desktopCapturer`
- Claude Vision analysis of each screenshot — extracts text, charts, code, UI state
- Interleaved live feed: transcript segments alongside visual context
- End-of-meeting summary and action item extraction
- Export to Markdown

### Coming in v2
- Smart sampling — only capture when screen content changes significantly
- Speaker diarization
- Searchable archive of past meetings
- Web dashboard

### Coming in v3
- Slack, Jira, Linear, Notion integrations
- Real-time note streaming
- Team workspace with shared history

---

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Desktop shell | Electron 31 |
| UI | React 18 + Tailwind CSS |
| Language | TypeScript 5 |
| Build tool | Vite 5 |
| Audio transcription | OpenAI Whisper API |
| Screen analysis | Anthropic Claude (vision) |
| Note generation | Anthropic Claude (text) |

---

## Getting Started

### Prerequisites

- Node.js 18+
- An [OpenAI API key](https://platform.openai.com/api-keys) (for Whisper transcription)
- An [Anthropic API key](https://console.anthropic.com/) (for Claude Vision + notes)

### Install

```bash
git clone git@github.com:ahmedbutt2015/friday.git
cd friday
npm install
```

### Configure

```bash
cp .env.example .env
```

Open `.env` and fill in your keys:

```
VITE_OPENAI_API_KEY=sk-...
VITE_ANTHROPIC_API_KEY=sk-ant-...
```

### Run

```bash
npm run dev
```

This starts Vite (renderer dev server) and Electron simultaneously. A small dark window will appear — that's Friday.

### Build for production

```bash
npm run build
```

---

## Usage

1. Launch Friday alongside your meeting (Zoom, Meet, Teams, or in-person)
2. Click **Start Meeting** — grant microphone access when prompted
3. Friday begins capturing audio and taking periodic screenshots automatically
4. Watch the live feed: transcript segments and screen descriptions appear as they're processed
5. Click **End Meeting** when done
6. Friday generates a summary and action items from everything captured
7. Click **Export Markdown** to save your notes

---

## Project Structure

```
friday/
├── electron/
│   ├── main.ts          # Main process — window, desktopCapturer, IPC
│   └── preload.ts       # Secure context bridge to renderer
├── src/
│   ├── App.tsx          # Session state machine (idle → recording → processing → ended)
│   ├── components/
│   │   ├── RecordingControls.tsx  # Start/stop/export UI
│   │   ├── TranscriptFeed.tsx     # Live interleaved feed
│   │   └── NotesSummary.tsx       # Post-meeting notes view
│   └── services/
│       ├── transcription.ts  # Whisper API
│       ├── vision.ts         # Claude Vision + note generation
│       └── export.ts         # Markdown export
└── PROJECT_PLAN.md           # Full product spec and roadmap
```

---

## Privacy

All data stays local by default. Audio is sent to OpenAI's Whisper API and screenshots are sent to Anthropic's Claude API for processing, but nothing is stored on any server — sessions exist only in memory and are exported only if you choose to.

---

## Roadmap

See [`PROJECT_PLAN.md`](./PROJECT_PLAN.md) for the full product specification, requirements, and phased development plan.

---

## License

MIT — see [LICENSE](./LICENSE) for details.
