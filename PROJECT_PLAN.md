# Friday — Project Plan

> AI-powered meeting notes that capture both what was *said* and what was *on screen*.

*Named after F.R.I.D.A.Y. — Tony Stark's AI assistant in the Marvel universe. Always watching, always listening, always two steps ahead.*

---

## Problem

Current meeting note tools (Otter.ai, Fireflies, tl;dv) only transcribe audio. When someone shares their screen — a dashboard, a code file, a Figma design, a spreadsheet — that visual context is completely lost from the notes. Notes say "John walked through the dashboard" with no record of what the numbers actually were.

---

## Solution

Friday runs alongside any meeting (Zoom, Google Meet, Teams, in-person). It:
1. Records audio and generates a transcript in real-time
2. Periodically captures screenshots during screen shares
3. Runs vision AI over those screenshots to extract meaningful content
4. Correlates visual content with transcript timestamps
5. Produces structured notes: what was said + what was shown + action items

---

## Target Users

- Product managers running sprint reviews or demos
- Developers in technical walkthroughs (code reviews, architecture sessions)
- Sales teams capturing live product demos
- Consultants and freelancers tracking client meetings

---

## Core Features

### MVP (v1)
- [ ] Screen recording with automatic sampling (screenshot every 15–30s)
- [ ] Audio capture + transcription (Whisper API)
- [ ] Vision AI analysis of screenshots (Claude / GPT-4o)
- [ ] Timestamp-linked notes: transcript segment + relevant screenshot summary
- [ ] Export to Markdown / PDF / Notion

### v2
- [ ] Smart sampling — detect screen share start/stop, only capture when content changes significantly
- [ ] Speaker identification (diarization)
- [ ] Action item extraction ("John will send the report by Friday")
- [ ] Searchable archive of past meetings
- [ ] Web dashboard to browse and edit notes

### v3
- [ ] Browser extension for capturing web-based meetings directly
- [ ] Integrations: Slack, Jira, Linear, Notion, Google Docs
- [ ] Real-time note streaming during the meeting
- [ ] Team workspace with shared meeting history

---

## Requirements

### Functional Requirements

| ID  | Requirement |
|-----|-------------|
| FR1 | Capture system audio during a meeting session |
| FR2 | Transcribe audio using speech-to-text with timestamps |
| FR3 | Capture screenshots at configurable intervals (default: 20s) |
| FR4 | Detect significant visual change between frames to avoid redundant captures |
| FR5 | Run vision AI on each captured frame to extract text, charts, code, UI elements |
| FR6 | Merge transcript segments with corresponding visual summaries |
| FR7 | Extract and list action items from the merged content |
| FR8 | Export final notes as Markdown, PDF, or plain text |
| FR9 | Allow user to start/stop/pause recording from a simple UI or hotkey |
| FR10 | Store session recordings and notes locally |

### Non-Functional Requirements

| ID   | Requirement |
|------|-------------|
| NFR1 | Transcription latency < 5s per segment (streaming preferred) |
| NFR2 | Screenshot analysis should complete within 10s per frame |
| NFR3 | App must not degrade meeting performance (CPU usage < 15% on M-series Mac) |
| NFR4 | All data stored locally by default — no cloud uploads without explicit opt-in |
| NFR5 | Must work with Zoom, Google Meet, Teams without any plugin on those platforms |
| NFR6 | Privacy-first: user controls what is captured and when |

---

## Technology Stack

### Desktop App (macOS first, then Windows)
| Layer | Technology | Reason |
|-------|-----------|--------|
| App framework | **Electron** or **Tauri** | Cross-platform desktop; Tauri preferred for lower memory footprint |
| UI | **React + Tailwind CSS** | Fast to build, component-friendly |
| Language | **TypeScript** (frontend) + **Rust** (Tauri backend) or **Node.js** (Electron) | Type safety + performance |

### Audio & Transcription
| Layer | Technology | Reason |
|-------|-----------|--------|
| Audio capture | macOS `AVFoundation` / `ScreenCaptureKit` (via native module) | System audio capture without meeting plugin |
| Transcription | **OpenAI Whisper API** (cloud) or **whisper.cpp** (local) | Accurate, timestamps included; local option for privacy |

### Screen Capture & Vision
| Layer | Technology | Reason |
|-------|-----------|--------|
| Screen capture | **ScreenCaptureKit** (macOS 12.3+) or `Electron desktopCapturer` | Native, low-overhead frame grabbing |
| Change detection | Pixel diff / perceptual hash (pHash) | Avoid redundant AI calls on static screens |
| Vision AI | **Claude claude-sonnet-4-6 (vision)** or **GPT-4o** | Extract text, diagrams, code, UI context from frames |

### Backend / Processing
| Layer | Technology | Reason |
|-------|-----------|--------|
| Local processing | **Node.js** or **Python** worker | Orchestrates transcription + vision calls |
| Storage | **SQLite** (via better-sqlite3 or Drizzle ORM) | Lightweight local DB for sessions and notes |
| File exports | **Markdown**, **PDF** (via Puppeteer or pdf-lib) | Universal formats |

### AI / APIs
| Service | Use Case |
|---------|----------|
| OpenAI Whisper | Audio transcription |
| Anthropic Claude (Vision) | Screenshot content extraction |
| Claude (Text) | Note summarization, action item extraction |

---

## Architecture Overview

```
┌─────────────────────────────────────────────────┐
│                    Friday App                    │
│                                                  │
│  ┌──────────┐   ┌───────────┐   ┌─────────────┐ │
│  │  Audio   │   │  Screen   │   │   UI / UX   │ │
│  │ Capture  │   │ Capture   │   │  (React)    │ │
│  └────┬─────┘   └─────┬─────┘   └──────┬──────┘ │
│       │               │                │         │
│  ┌────▼───────────────▼────────────────▼──────┐  │
│  │            Orchestrator (Node/Rust)         │  │
│  │  - Timestamps audio chunks                 │  │
│  │  - Triggers screenshots on change          │  │
│  │  - Queues AI API calls                     │  │
│  └───────────────┬─────────────┬──────────────┘  │
│                  │             │                  │
│         ┌────────▼──┐   ┌──────▼───────┐         │
│         │  Whisper  │   │  Claude API  │         │
│         │  (STT)    │   │  (Vision +   │         │
│         └────────┬──┘   │   Summary)   │         │
│                  │      └──────┬───────┘         │
│                  └──────┬──────┘                 │
│                  ┌──────▼──────┐                 │
│                  │   SQLite    │                 │
│                  │  (Storage)  │                 │
│                  └──────┬──────┘                 │
│                  ┌──────▼──────┐                 │
│                  │   Export    │                 │
│                  │  MD / PDF   │                 │
│                  └─────────────┘                 │
└─────────────────────────────────────────────────┘
```

---

## Development Phases

### Phase 1 — Proof of Concept (2 weeks)
- Screen + audio capture working on macOS
- Manual trigger: capture screenshot → send to Claude vision → get back description
- Basic transcript from Whisper
- Merge output into a flat text file

### Phase 2 — MVP (4 weeks)
- Automatic sampling with change detection
- Timestamped merging of transcript + visual context
- Simple UI: start/stop, live transcript view
- Export to Markdown

### Phase 3 — Polish + v2 Features (6 weeks)
- Action item extraction
- Speaker diarization
- Searchable notes archive
- Web dashboard
- PDF export

---

## Risks & Mitigations

| Risk | Mitigation |
|------|-----------|
| macOS screen recording permissions | Use ScreenCaptureKit with proper permission prompts; guide user through setup |
| AI API cost at scale | Cache repeated frames (pHash dedup); local Whisper for transcription |
| Privacy concerns | All processing local by default; clear UI showing what is being captured |
| Meeting platform TOS | App captures system audio/screen natively — no injection into meeting apps |
| Cross-platform complexity | Ship macOS first, validate, then expand to Windows |

---

## Success Metrics (MVP)

- Notes include visual context in > 80% of screen-share segments
- User can export usable notes within 60s of meeting end
- CPU usage stays below 15% during a 1-hour meeting on Apple M-series

---

*Created: 2026-08-10*
