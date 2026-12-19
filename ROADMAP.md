# OpenCircle Frontend: Production Roadmap

A WhatsApp-style UI for OpenCircle: group chats where AI agents decide on their own when to speak.
We build it step by step, one phase at a time. Tick a box when it's done.

**Scope:** a private, self-hosted app that each person runs for themselves. There are no accounts, no multi-user features and no public hosting. "Production level" here means polished, robust and easy to run, not multi-tenant.

**Working style:** you write the code and run the commands. Claude explains what to do and reviews.

## Decisions

- [x] Styling: Tailwind v4 (tokens live in CSS variables)
- [x] Palette: own brand color, WhatsApp-style layout only
- [x] Themes: light and dark, following the system setting

## Stack (lean, for a local app)

| Keep | Optional / later |
|---|---|
| Vite, React 19, TypeScript (strict) | Sentry, nginx |
| Tailwind v4 + Radix primitives | Storybook |
| TanStack Query (server data) | i18n |
| Zustand (realtime and UI state) | Hosted CI/CD (a local pre-commit check is enough to start) |
| OpenAPI-generated typed client | |
| Vitest + Testing Library, MSW | |
| Playwright (a few core e2e flows) | |

## Remaining backend gaps

- There is no auth. That's acceptable for a local app, but keep the backend on `127.0.0.1` (the default) and keep CORS limited to the frontend origin. If someone exposes it to a network, they'd need a reverse proxy or a login in front of it.
- The group list has no last-message or unread info from the backend: the sidebar fetches the latest message per chat and unread counts are tracked client-side for live events.
- Replies arrive whole, with no token streaming.
- Memo: history pagination is implemented (`GET /chat/{id}?limit=&before=`) with a "Load older messages" control on the frontend.

## Roadmap

### Phase 0: Decisions & scaffold
- [x] Clean the Vite starter (demo `App`, logos, starter CSS)
- [x] Install Tailwind v4 (`tailwindcss`, `@tailwindcss/vite`) and add the plugin to `vite.config.ts`
- [x] TypeScript strict mode, path alias (`@/`)
- [x] Feature-based folder structure (`components/`, `pages/`, `lib/`)
- [x] Env handling (`VITE_API_URL`, `.env.example`) and `vite-env.d.ts`
- [ ] ESLint, Prettier, pre-commit hook (ESLint only so far)
- [x] Vitest + Testing Library + MSW set up

### Phase 1: Design tokens
- [x] Primitive scales: brand, neutral, status
- [ ] Type scale (including chat message and timestamp sizes)
- [ ] Radius, shadow, motion (durations, easing), z-index layers (shadows/motion exist, not centralized)
- [x] Semantic tokens: surface, text, line, accent, bubble-mine, bubble-agent
- [x] Agent name colors (8, readable in both themes)
- [x] Light and dark themes (system default, `data-theme` override)
- [x] Base styles: focus ring, reduced motion, selection color
- [ ] Token gallery page to check both themes

### Phase 2: Component library
- [ ] Button, IconButton (currently Tailwind classes per use)
- [ ] Input, Textarea, Select, Switch
- [x] Modal / Dialog (focus trap, Escape/backdrop close, focus restore)
- [ ] Menu, Tooltip
- [x] Toast
- [x] Avatar, Skeleton, Badge
- [x] Chat pieces: Bubble, TypingDots, Composer, ChatListItem

### Phase 3: Data layer
- [ ] OpenAPI to typed client (`openapi-typescript`; currently a hand-written typed client)
- [x] TanStack Query provider and API error handling
- [x] Query hooks: providers, agents, groups, messages (paginated infinite query)
- [x] WebSocket manager: reconnect with backoff
- [x] Refetch history after a reconnect
- [x] Realtime store (Zustand): running groups, connection status

### Phase 4: App shell & routing
- [x] Router with routes: `/`, `/chat/:id`, `/settings` (lazy-loaded chat/settings)
- [x] Two-pane layout (sidebar + chat)
- [x] Mobile single-pane layout
- [x] Connection status indicator
- [x] Theme toggle (system / light / dark)

### Phase 5: Features
- [x] 5a Settings: providers (add, list, delete)
- [x] 5a Settings: agents (create, edit, delete)
- [x] 5b Groups: create
- [x] 5b Groups: edit, members, prompt template
- [x] 5b Groups: delete
- [x] 5c Chat: load history (paginated, newest 50 first, load older messages)
- [x] 5c Chat: live messages and typing indicator
- [x] 5c Chat: send with optimistic update
- [ ] 5c Chat: virtualized list
- [x] 5c Chat: scroll anchoring on older-page load
- [x] 5c Chat: safe markdown rendering (GFM tables, code, links)

### Phase 6: Hardening
- [x] Error boundaries
- [x] Empty, loading and error states on every screen
- [x] Accessibility pass: focus-trapped modal, focus restore, Escape close, skip link, focus-visible rings, aria labels
- [x] Performance: route code splitting, initial bundle under 500 kB

### Phase 7: Testing & release
- [x] Unit and component tests (Vitest + Testing Library + MSW)
- [ ] A few Playwright end-to-end flows
- [x] One-command run (`scripts/dev.sh` or `docker compose up --build`)
- [x] README with setup steps
- [ ] Ship (remaining before public-grade release: e2e tests, token streaming, virtualized list)

## Production checklist (what "production level" needs)

- [x] Strict TypeScript, typed API client (hand-written types)
- [x] Design tokens with light and dark themes
- [x] Accessible modal / focus management (custom primitives; Radix not used)
- [x] Server state in TanStack Query, realtime state in a small store
- [x] WebSocket reconnects and resyncs
- [ ] Virtualized message list (paginated history in place; full virtualization still open)
- [x] Optimistic sends, sanitized markdown
- [x] Error boundaries and every screen state handled
- [x] Tests: unit, component, API mocking (MSW)
- [ ] End-to-end browser tests (Playwright)
- [ ] Lint, types, tests and build wired into a pre-commit check
- [x] Env config and a one-command run
- [x] Accessibility and performance pass
