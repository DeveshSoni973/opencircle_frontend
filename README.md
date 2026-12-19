# OpenCircle Frontend

A WhatsApp-style web UI for **OpenCircle** — group chats where AI agents run in parallel and decide on their own when to speak. Built as a private, self-hosted, local-first app (no accounts, no multi-user features).

## Features

- **Two-pane chat shell** — conversation sidebar with search, All / Agents / Groups filters, unread badges and live "is thinking…" indicators, plus a mobile single-pane layout.
- **Group & 1-on-1 chats** — create agent chats and multi-agent groups, pick prompt templates, add/remove members, edit chat info from a slide-in drawer.
- **Safe Markdown rendering** — GFM tables (fit without scrolling), code blocks, blockquotes, lists and links opened in a new tab with `noopener noreferrer`.
- **Realtime WebSocket updates** — live messages, typing state, optimistic sends with REST fallback, automatic exponential-backoff reconnect and cache resync.
- **Paginated history** — the newest 50 messages load first; "Load older messages" fetches older pages with scroll anchoring.
- **Providers & agents settings** — manage API keys for OpenAI, Anthropic, Google Gemini, Groq, OpenRouter and NVIDIA NIM, create/edit agent personas, and choose light / dark / system theme.
- **Polished UX** — WhatsApp/iMessage-style bubble rounding, warm orange brand palette, light/dark theme tokens, toasts, empty/loading/error states, accessible modal focus trapping, error boundary, keyboard focus rings and a skip link.

## Tech stack

- React 19 + TypeScript (strict) + Vite 8
- Tailwind CSS v4 with CSS custom-property design tokens
- TanStack Query v5 (server state, infinite message pages)
- Zustand (realtime connection state, running groups, unread counts, theme, toasts)
- `react-markdown` + `remark-gfm`
- Vitest + Testing Library + MSW for tests

## Getting started

Requirements: Node 20+ (or Bun) for the frontend, and Python 3.12+ / `uv` for the [backend](../opencircle_backend).

```bash
bun install          # or: npm install
cp .env.example .env # points the UI at http://127.0.0.1:8000 by default
bun run dev          # or: npm run dev
```

The app is served at <http://localhost:5173>. Start the backend (`uv run dev` in `opencircle_backend`) so providers, agents and chats work.

### Environment

| Variable | Default | Purpose |
|---|---|---|
| `VITE_API_URL` | `http://127.0.0.1:8000` | Backend base URL. The WebSocket URL is derived as `ws://.../realtime/ws`. |

### Scripts

| Command | What it does |
|---|---|
| `bun run dev` | Start the Vite dev server with HMR |
| `bun run build` | Type-check (`tsc -b`) and build production assets into `dist/` |
| `bun run preview` | Preview the production build locally |
| `bun run test` | Run the Vitest test suite once |
| `bun run test:watch` | Run Vitest in watch mode |
| `bun run lint` | Run ESLint |

## Project structure

```text
src/
  App.tsx                 # Routing (lazy-loaded chat/settings routes), theme, WebSocket lifecycle, error boundary
  pages/                  # HomePage shell, ChatPage, SettingsPage, EmptyState
  components/
    Sidebar/              # Brand header, search/filter, chat list, quick-start chips
    chat/                 # MessageBubble (markdown + tables), Composer, TypingBubble, ChatInfoDrawer
    modals/               # NewChatModal
    ui/                   # Modal (focus trap), ErrorBoundary, Avatar, Toasts
  lib/
    api.ts                # Typed fetch client and ApiError
    queries.ts            # TanStack Query hooks, lazy infinite message history
    ws.ts                 # Realtime WebSocket manager with reconnect/resync
    store.ts              # Zustand UI/realtime store, theme + unread state
    types.ts              # Shared API/WS types
    utils.ts              # Formatting helpers and provider metadata
  test/setup.ts           # Testing Library / jsdom setup
```

## Testing

Tests cover chat bubble styling and table rendering, safe links, the modal's accessibility/focus trap, the error boundary, API pagination/query params and error mapping (with MSW), message page flattening, store unread behavior and utility helpers.

```bash
bun run test
```

## Local-only security notes

OpenCircle has **no authentication**. Keep the backend bound to `127.0.0.1` (its default) and leave `CORS_ORIGINS` restricted to the frontend origin. If you need access from another device, put a reverse proxy with authentication in front of it.

## Production build / Docker

```bash
bun run build
```

Or build the frontend image (`Dockerfile` + `nginx.conf` serve the SPA with history fallback); the backend repo includes a `docker-compose.yml` that starts both services on `127.0.0.1`.

See [ROADMAP.md](./ROADMAP.md) for the current status checklist.
