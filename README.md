# MindWeave — Mind-Map Text Organizer

[![Live Demo](https://img.shields.io/badge/Live%20Demo-Vercel-000000?style=flat-square&logo=vercel)](https://mindweave-mind-map-organizer.vercel.app)

**[Open Live App →](https://mindweave-mind-map-organizer.vercel.app)**

MindWeave helps students turn messy, unstructured brainstorm lists into clean, interactive mind maps paired with a synchronized indented-tree view. Powered by **Google AI Studio (Gemini)** and built with **Next.js App Router**, **TypeScript**, and **Tailwind CSS**.

## Features

- **Paste & Organize with Google AI Studio**: Paste bullet points, numbered lists, rough notes, or comma-separated ideas, optionally override the central topic, and let Gemini group them into a structured hierarchy (central topic → main branches → sub-branches).
- **Interactive Mind Map Canvas**:
  - Balanced radial split or horizontal right-expanding layout toggle
  - Drag to pan, scroll to zoom, and one-click fit-to-view
  - Smooth color-coded Bézier connectors matching branch families
  - Hidden descendant count badges when branches are collapsed
- **Synchronized Indented-Tree View**:
  - Displayed alongside the mind map on desktop (tabbed on mobile/tablet)
  - Real-time node search & filtering
  - Clicking a node in the tree expands its ancestors and centers it on the mind map
- **Edit & Refine**:
  - Collapse and expand individual branches or the entire map
  - Double-click any node (or press `F2` / click the pencil icon) to rename inline in either view
  - Add child nodes and delete branches with full **Undo / Redo** (`Ctrl/Cmd+Z`, `Ctrl/Cmd+Shift+Z`)
  - Auto-saved locally in `localStorage`
- **Export as Text**:
  - Copy or download as **Indented Tree** (ASCII box-drawing), **Markdown**, **Plain Outline**, or **JSON**
  - Option to respect currently collapsed branches or export the full tree
- **Non-AI Local Preview**: Includes a sample map and a clearly labeled keyword-based local grouping preview so the UI can be explored even before configuring an API key.

## Tech Stack

- **Framework**: Next.js 15 (App Router) + React 19 + TypeScript
- **Styling**: Tailwind CSS v4 + Lucide Icons
- **AI SDK**: `@google/genai` (Google AI Studio / Gemini structured JSON output)
- **Validation**: Zod

## Project Structure

```text
├── .env.example                 # Environment variable template (no real keys)
├── src/
│   ├── app/
│   │   ├── api/
│   │   │   ├── organize/route.ts  # Server-side Google AI Studio endpoint
│   │   │   └── status/route.ts    # Safe boolean config status check
│   │   ├── globals.css
│   │   ├── layout.tsx
│   │   └── page.tsx
│   ├── components/
│   │   ├── ExportModal.tsx        # Copy/download in Tree, Markdown, Outline, JSON
│   │   ├── Header.tsx             # App bar, Undo/Redo, Organize & Export triggers
│   │   ├── IdeasInputModal.tsx    # Brainstorm paste form, validation & presets
│   │   ├── MindMapCanvas.tsx      # Pan/zoom SVG + HTML interactive mind map
│   │   ├── MindMapWorkspace.tsx   # Main state, history & localStorage persistence
│   │   └── TreePanel.tsx          # Indented-tree sidebar with search & editing
│   └── lib/
│       ├── export.ts              # Text/Markdown/Outline/JSON serializers
│       ├── layout.ts              # Balanced radial & horizontal layout engine
│       ├── local-organizer.ts     # Optional non-AI keyword fallback
│       ├── palette.ts             # Branch accent color themes
│       ├── samples.ts             # Built-in student brainstorm examples
│       ├── tree-utils.ts          # Immutable tree operations
│       └── types.ts               # Shared TypeScript types & Zod schemas
```

## Getting Started

### 1. Prerequisites

- Node.js 18.18+ (Node 20+ recommended)
- npm 9+
- A Google AI Studio API key from [aistudio.google.com/apikey](https://aistudio.google.com/apikey)

### 2. Install Dependencies

```bash
npm install
```

### 3. Configure Environment Variables

Copy `.env.example` to `.env.local` and add your Google AI Studio key:

```bash
cp .env.example .env.local
```

```env
GEMINI_API_KEY=your_google_ai_studio_api_key_here
GEMINI_MODEL=gemini-3.5-flash-lite
```

| Variable | Required | Default | Description |
| --- | --- | --- | --- |
| `GEMINI_API_KEY` | Yes (for AI mode) | — | Server-side API key from Google AI Studio. Never exposed to the browser. |
| `GEMINI_MODEL` | No | `gemini-3.5-flash-lite` | Gemini model used for structured mind-map generation. |

> **Security note:** `.env.local` is ignored by `.gitignore`. Never commit real API keys or tokens to version control.

### 4. Run Locally

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

### 5. Production Build & Checks

```bash
npm run typecheck
npm run lint
npm run build
npm run start
```

## Error Handling & Validation

- Validates brainstorm text length (5–15,000 characters) and central topic length on both client and server (`zod`).
- Uses Gemini structured JSON schema output (`responseMimeType: "application/json"`) and validates the returned hierarchy before rendering.
- Returns clear HTTP responses for missing API keys (`503`), invalid API keys (`401`), rate limits (`429`), and malformed AI responses (`502`).

## Deployment

Deployed on **Vercel** with automatic deployments from the `main` branch:

- **Production URL:** [https://mindweave-mind-map-organizer.vercel.app](https://mindweave-mind-map-organizer.vercel.app)
- **Required Environment Variables:** `GEMINI_API_KEY` (secret) and optional `GEMINI_MODEL` (defaults to `gemini-3.5-flash-lite`) configured in Vercel Project Settings.
