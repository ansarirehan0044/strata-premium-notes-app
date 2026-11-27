# STRATA — Editorial Notes & Productivity Workspace

A local-first, minimalist notes and productivity application built with **React**, **TypeScript**, **Vite**, and **Tailwind CSS**. Designed around an editorial **Midnight Black & Muted Gold** visual system with strict `0px` rectangular geometry, distraction-free writing surfaces, and integrated document, spreadsheet, progress, finance, and meeting workflows.

---

## Visual Design System

STRATA uses a strict architectural palette and sharp rectangular geometry across all views, modals, toolbars, inputs, and charts:

| Token | Value | Usage |
| :--- | :--- | :--- |
| **Primary Background** | `#101112` | Workspace canvas, editor backdrop, global base |
| **Surface** | `#1C1E20` | Panels, sidebars, inputs, modals, table headers |
| **Accent** | `#C5A46D` | Active states, primary actions, focus borders, indicators |
| **Primary Text** | `#E8E5DE` | Headings, body copy, primary labels |
| **Secondary Text** | `#A3A3A3` | Metadata, timestamps, muted controls |
| **Border Radius** | `0px` | Enforced globally across all components |
| **Typography** | `Inter`, `Manrope`, `JetBrains Mono` | Editorial UI, writing canvas, and monospace metrics |

---

## Core Features

### Notes & Word Documents
- **Structured Writing Canvas:** Rich-text editing with `H1`–`H3` hierarchy, bold/italic/underline formatting, blockquotes, code blocks, live `SAVING...` / `SAVED` indicators, and word/character counters.
- **Document Mode:** Dedicated page layout with font family/size selectors, paragraph alignment, text color options, and a customizable table builder.
- **Slash Commands (`/`):** Insert headings, checklist tasks, code blocks, blockquotes, wiki links (`[[Note]]`), sketch canvas, voice dictation, or open AI Copilot directly from the editor.
- **Media & Voice:** Upload images, sketch via the built-in HTML5 drawing canvas (`DrawingCanvas`), dictate notes using the Web Speech API, or listen with speech synthesis.
- **Multi-Format Export:** Export notes and documents to **Markdown (`.md`)**, **Plain Text (`.txt`)**, **HTML (`.html`)**, **PDF (`.pdf`)**, and **MS Word (`.doc`)**.

### Spreadsheets (`SpreadsheetEditor`)
- Interactive cell grid with **formula evaluation** (`=SUM`, `=AVERAGE`, `=MAX`, `=MIN`, `=COUNT`, and arithmetic expressions).
- Cell styling (bold, italic, underline, alignment, font family/size, text & fill colors), resizable columns, range drag-selection, copy/paste, and row/column context menus.
- Real-time **Bar** and **Distribution** SVG charts for selected ranges and **MS Excel (`.xls`)** export.

### Progress & Finance Trackers (`TrackerEditor`, `ExpenseEditor`)
- **Progress Trackers:** Configurable rows/intervals/targets, grade tiers (`A–F`), interactive Line, Bar, and Radar SVG charts, and diagnostic progress reports.
- **Finance Trackers:** Income and expense ledger, category manager, distribution & trend charts, and automated cashflow diagnostics.

### Meetings, Vault & Organization
- **Meetings (`AutoBriefings`):** Calendar-backed meeting pipeline with Pre-Meeting and Post-Meeting summary workspaces.
- **Basic Details (`BasicDetails`):** Local profile storage for one-click form autofill.
- **Organization & Security:** Custom folders, `List` / `Grid` workspace views, multi-select batch actions, manual drag-and-drop sorting, Pin, Archive, Trash with restore, and 4-digit passcode locking (`LockScreen`) with optional active-list hiding.

### AI Copilot (`src/utils/aiService.ts`)
- Docked AI Copilot drawer with quick presets (**Summarize**, **Action Items**, **Refine Writing**, **Expand Ideas**) and inline text-selection prompt suggestions.
- Supports **Google Gemini API** (`gemini-2.5-flash`) or a **Local Ollama** server, configured locally in `localStorage`.

---

## Getting Started

### Prerequisites
- **Node.js** (v18+ recommended)
- **npm**

### Installation & Local Development

```bash
# Clone the repository
git clone https://github.com/ansarirehan0044/strata-premium-notes-app.git
cd strata-premium-notes-app

# Install dependencies
npm install

# Start the Vite development server
npm run dev
```

Open `http://localhost:5173/` in your browser.

### Available Scripts

| Command | Description |
| :--- | :--- |
| `npm run dev` | Starts the Vite development server with HMR |
| `npm run build` | Runs TypeScript type checking (`tsc -b`) and builds the production bundle |
| `npm run lint` | Runs `oxlint` across the codebase |
| `npm run preview` | Serves the production build locally via Vite preview |

---

## Keyboard Shortcuts

| Shortcut | Action |
| :--- | :--- |
| `Ctrl + K` / `Cmd + K` | Focus workspace search bar |
| `Alt + N` | Create a new note |
| `Alt + H` | Return to workspace home |
| `Alt + S` | Toggle sidebar drawer |
| `Ctrl + B` / `I` / `U` | Bold, Italic, Underline |
| `Ctrl + 1` / `2` / `3` / `0` | Heading 1, Heading 2, Heading 3, Paragraph |
| `Ctrl + Z` / `Ctrl + Y` | Undo / Redo |
| `Ctrl + /` | Open keyboard shortcuts reference |
| `Esc` | Close active modals and menus |

---

## Project Structure

```text
src/
├── App.tsx                         # Main application shell, state & modal orchestration
├── index.css                       # Midnight Black & Muted Gold tokens, global 0px radius rules
├── types.ts                        # TypeScript interfaces (Note, Category, SortOption)
├── services/
│   └── api.ts                      # Local offline user profile & audit log service
├── utils/
│   └── aiService.ts                # Gemini API & local Ollama integration
└── components/
    ├── Sidebar.tsx                 # Persistent navigation, folders & system filters
    ├── Dashboard.tsx               # Structured List/Grid workspace, search, sort & batch actions
    ├── NoteEditor.tsx              # Rich-text/document editor, formatting bar, export & AI Copilot
    ├── SpreadsheetEditor.tsx       # Formula grid, formatting & range charts
    ├── TrackerEditor.tsx           # Configurable metric tracker, charts & analytics
    ├── ExpenseEditor.tsx           # Financial ledger, category breakdown & diagnostics
    ├── AutoBriefings.tsx           # Calendar & pre/post meeting briefing workspace
    ├── BasicDetails.tsx            # Profile credentials & form autofill helper
    ├── DrawingCanvas.tsx           # HTML5 sketch canvas modal
    ├── LockScreen.tsx              # 4-digit passcode lock & setup screen
    ├── EmptyState.tsx              # Minimalist workspace empty state
    ├── AccountModals.tsx           # Local account authentication & settings modal
    └── DeveloperDashboard.tsx      # Local developer approval & feedback console
```

---

## Data Persistence

All notes, folders, preferences, meeting briefings, profile details, feedback entries, and optional AI configuration are stored locally in the browser via `localStorage` and `sessionStorage`—no external database server is required to run the workspace.

---

## Contributors

- **Isa Qureshi**

