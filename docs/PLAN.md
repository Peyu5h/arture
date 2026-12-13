# Arture v2: build plan

Status: approved direction, written 2026-12-05 from eleven research reports (`docs/research/`). This is the single source of truth for what to build, in what order and how to know it is done. Agent rules live in `/CLAUDE.md`; progress lives in `docs/PROGRESS.md`.

Contents
0. How to use this plan
1. Product
2. Experience bar
3. Requirements
4. Stack decisions
5. Architecture
6. Engine spec
7. AI agent spec
8. Design system
9. Landing page and marketing site
10. App surfaces
11. Phases, milestones, dependencies
12. Parallel workstreams
13. Testing and verification
14. AI spend during development
15. Performance budgets
16. Security
17. Environment and secrets
18. Salvage, deletion and port map
19. Risks and owner decisions (defaults chosen)
20. Future scope
21. Research index

---

## 0. How to use this plan

- Reading order: `CLAUDE.md`, this file, `docs/PROGRESS.md`, then the research file named in the section you are working on.
- Versions in the research files were checked with `npm view` on 2026-12-05. At install time run `npm view <pkg> version` again and pin exact versions. For any fast-moving API (Cloudflare Agents/Think, AI SDK 7, Next.js 16, Better Auth, Tailwind 4, Yjs providers) read the installed version's docs before writing code.
- Reference repositories are not vendored. Clone read-only when a task needs them, never run their scripts, and attribute any ported code in `NOTICE.md`:
  ```bash
  mkdir -p /tmp/refs && cd /tmp/refs
  git clone --depth 1 https://github.com/onlook-dev/onlook                  # Apache-2.0, studio 2.0 (Electron)
  git clone --depth 1 -b v1 https://github.com/onlook-dev/onlook onlook-v1  # Apache-2.0, web editor + AI SDK
  git clone --depth 1 https://github.com/clawnify/OpenDesign opendesign     # MIT
  git clone --depth 1 https://github.com/presenton/presenton                # Apache-2.0
  git clone --depth 1 https://github.com/Augani/openreel-video openreel     # MIT
  git clone --depth 1 https://github.com/reactive-resume/reactive-resume    # MIT
  ```
- The owner's private agent projects are not available to you. Everything worth taking from them is distilled in `docs/research/02-agent-patterns-from-local-repos.md`.
- If reality contradicts this plan, record it under "Decision changes" in PROGRESS.md and update this file in the same commit.

---

## 1. Product

Arture is an AI-native creative suite. You describe what you want, it is designed live on a real canvas, and you keep editing with pro-grade tools. Every document type shares one workspace, one document engine family, one agent and one design system.

Modules, in build order:

| Module | What it makes | Reference class |
|---|---|---|
| Design | posters, social posts, thumbnails, flyers, cards, print | Canva, Figma, Polotno |
| Slides | decks, pitch decks, reports | Gamma, Pitch, Presenton |
| Docs | documents, briefs, resumes, proposals | Notion, Google Docs |
| Sheets | spreadsheets, tables, charts | Google Sheets, Univer |
| Image | photo edits, background removal, AI edit and generate | Photopea-lite, Canva photo editor |
| Video | short-form cuts, captions, reels | CapCut web, OpenReel |
| Sites | landing pages and simple sites, published | Framer, Lovable, Onlook |

Why people pick it over the incumbents:
1. It is instant. Local-first editing, no spinners, opens from disk, works offline.
2. The AI edits the real document live, streams its changes onto the canvas, and every AI run is one undo step.
3. Real templates and brand kits that the AI uses as structure, so output is designed rather than generic.
4. Honest export: PNG, SVG, vector PDF, editable PPTX, DOCX, XLSX, MP4.
5. Open: our MCP server lets Claude, Cursor, Codex, Gemini CLI or OpenClaw edit designs with the user's own subscription; bring your own API keys; desktop app with local models.

Non-goals for v1: real-time multiplayer editing UI (the sync layer supports it, the UI ships later), plugins, a mobile editor, print fulfilment, social scheduling.

---

## 2. Experience bar

These are acceptance criteria, not slogans. Every PR is judged against them.

1. Instant. Any local action paints in the next frame. No spinner for anything local. Network work happens in the background with optimistic UI.
2. Never lose work. Every change is durable locally within 100 ms and synced when online. Save state is always visible and truthful.
3. Undo everything, including AI runs, as single steps, with selection restored.
4. AI shows instead of tells. Plans appear first, changes stream onto the canvas, results arrive as cards with Apply/Undo. The AI never hands the user prose instructions to carry out by hand.
5. Keyboard-first. Every action is in the command palette (Mod+K) with its shortcut shown.
6. Sharp, monochrome, dense, calm. Colour carries meaning (selection, status, one signal accent). Nothing looks generated.
7. Honest. No fake metrics, logos or testimonials. The AI says what it cannot do.

### 2.1 Owner review, 2026-12-09: the professional bar

The owner reviewed the Phase 0 screens and called them AI slop: they work, but they read like a generated template, not like Canva, Figma, Linear, Framer or Pitch. These rules come from that review and apply to every UI item from now on.

What was wrong (from the Phase 0 screenshots):
- Dashboard: large dead areas; a sidebar holding only "Home"; preset tiles are empty grey outlines; no prompt box; nothing shows what the product can do; the theme switch sits loose at the bottom of the sidebar; no "continue where you left off".
- Landing: a text-only hero, no product imagery, no motion, a static list of giant serif words. Nothing shows the real product.
- Editor: works, but bare. No layers panel, context toolbar, page strip, file menu, share or export.

The bar:
1. **Reference parity.** Every screen is built against a named reference (dashboard: Canva home and Figma file browser; editor: Figma and Canva; landing: Framer, Linear, Pitch, rxresu.me). Before a UI item is ticked, a screenshot of ours and of the reference sit side by side at 1440 and 1280 wide, and the gap list is empty or recorded.
2. **Show, never tell.** No section, tile or card is text only. Each one carries a real visual: an engine-rendered thumbnail, a live mini UI, a screen capture or a short motion loop of the real app. Empty grey boxes are banned.
3. **Density with purpose.** No unexplained empty region bigger than a quarter of the viewport at 1280, 1440 or 1920. Layouts use a max content width (1440) and fill it deliberately. Sidebars carry real navigation, not one link.
4. **Capabilities up front.** Home shows everything the product can make or open (design, slides, doc, sheet, whiteboard, image edit, video, site, import a file, custom size), each with a visual. Planned modules are shown honestly as "Soon", but still drawn properly.
5. **Resume first.** Home opens with the last edited draft as a large card with Open, beside the prompt box.
6. **Settings live in settings.** Theme and mode go in the account menu and Settings > Appearance, not as loose controls in the chrome.
7. **Motion is product, not decoration.** The landing page shows the product working: scripted MiniCanvas, module loops, scroll-driven scenes (section 9). App motion stays short and functional (section 9.3 and research 07).
8. **No glitches.** Zero layout shift, no flash of the wrong theme or font, no overlapping chrome (including dev overlays), no clipped or overflowing text, every control with hover, active, focus-visible and disabled states, and correct states at every breakpoint. A glitch found in review is a failing check.
9. **Review gate.** Each UI item passes `pnpm shots` in light and dark plus a visual-reviewer subagent pass against the reference and research 07 before it is ticked. Findings are fixed, not filed.

---

## 3. Requirements

IDs are referenced from PROGRESS.md and tests. "Verify" is the acceptance check.

### 3.1 Platform (PLAT)
- PLAT-1 pnpm + Turborepo monorepo (layout in 5.2). `pnpm dev` starts web (with its API), sync and agent locally with no cloud account: Miniflare for Workers and DO, Postgres via PGlite or a local container. Verify: fresh clone, `pnpm i && pnpm dev`, sign in as guest, open editor.
- PLAT-2 GitHub Actions: `pnpm check`, Playwright smoke, engine bench budgets, size-limit per route, Lighthouse CI on marketing. Verify: CI green on `rebuild`.
- PLAT-3 Environments dev, preview, prod via wrangler envs. All config parsed by zod at startup; missing required config fails fast with a clear message.
- PLAT-4 Observability: request id and turn id on every log line; Sentry (browser lazy, Workers SDK); PostHog lazy after idle. Off when keys absent.

### 3.2 Auth and accounts (AUTH)
- AUTH-1 Better Auth: email magic link, Google, GitHub, passkeys, guest (anonymous) that upgrades on sign-up keeping all work.
- AUTH-2 Workspaces (organizations) with roles owner, admin, editor, viewer; invites by email and link.
- AUTH-3 Session cookie cache (no DB hit per request); sign out everywhere; account export and delete.
- AUTH-4 WebSocket auth by short-lived ticket (section 5.6). Durable Objects never trust a client-supplied user id.
- AUTH-5 Strict rate limits on auth endpoints. Verify: e2e for each sign-in method with mocked providers; rate-limit test.

### 3.3 Workspace (WS)
- WS-1 Folders, documents of any kind, recent, starred, trash (30-day restore), duplicate, move, rename inline.
- WS-2 Search: title and text content (Postgres FTS + trigram) at MVP, semantic later.
- WS-3 Share links (view, comment, edit) with optional expiry; tokens stored hashed; member permissions inherited from folder.
- WS-4 Lists render from the persisted query cache instantly, revalidate in the background, prefetch on hover. Thumbnails lazy, virtualized grids.

### 3.4 Design editor (ED)
- ED-1 New document from size presets (Instagram post/story, LinkedIn, X, YouTube thumbnail, A4, Letter, poster, business card, 16:9 slide, custom) and from templates.
- ED-2 Tools: select V, frame F, rectangle R, ellipse O, line L, text T, image (upload, drop, paste), hand H/space, zoom Z. Pen/path P in a later slice.
- ED-3 Selection: click, shift multi, marquee, Mod-click deep select, double-click to enter group or edit text, Esc to go up a level.
- ED-4 Transform: move, resize, rotate handles; shift constrain; alt from centre; smart snapping to edges, centres and equal spacing with guides; arrow nudge (shift x10); align and distribute; flip; lock/hide.
- ED-5 Layers panel: tree, rename, drag reorder, lock, hide, search, select-on-click.
- ED-6 Inspector: position, size, rotation, fills (solid, gradient, image), strokes, corner radius, opacity, blend, effects (shadow, blur), text (font, size, weight, line height, letter spacing, alignment, auto size), image (crop, fit, filters, replace, remove background), frame auto-layout (direction, gap, padding, alignment).
- ED-7 Edit: copy, paste (internal, OS images, SVG, text), duplicate Mod+D, group Mod+G, ungroup Shift+Mod+G, delete, select all, undo/redo.
- ED-8 Pages: multiple pages per document, page strip with thumbnails, reorder.
- ED-9 Assets: uploads (local first: the file is kept in the browser's IndexedDB keyed by sha256 and the design points at `local:<sha>` at once; then a server-signed direct upload to Cloudinary free, an `assets` row per workspace and hash, and the reference swaps to the CDN url outside undo), stock photos (Unsplash, Pexels and Pixabay via a server route, copied to Cloudinary when placed), icons and stickers (MIT, ISC and Apache Iconify sets built into static chunks), our own shapes, curated fonts (OFL, self-hosted, picker with categories), brand kit colours, fonts and logos. Built-in library search runs client-side over a prebuilt index with filters and related tags; user assets use Postgres FTS. Details: `research/13-assets-search-storage.md`.
- ED-10 Export: PNG, JPG, WebP at 1x to 4x, SVG, vector PDF with embedded fonts, multi-page PDF; PPTX for decks. Selected-only or page or all pages.
- ED-11 Command palette, shortcuts dialog (`?`), context menu, zoom pill (fit, 50, 100, 200), rulers and guides (later slice).
- ED-12 Version history: automatic snapshots and named versions; restore creates a new version.
- ED-13 Share and presence: share dialog; presence avatars and remote cursors when two sessions are open (sync supports it from day one).

### 3.5 Saving (SAVE)
- SAVE-1 Every committed change is in IndexedDB within 100 ms and on the server within 1 s when online.
- SAVE-2 Save indicator states: Saved, Saving, Offline (n changes kept locally), Error (retrying). Never blocks editing.
- SAVE-3 Flush on `visibilitychange` and `pagehide`; retry with backoff; Yjs merge on reconnect.
- SAVE-4 Zero data loss on reload, crash, offline editing and two tabs. Verify: Playwright tests that close the context mid-edit, toggle offline, and edit in two tabs, then reopen and compare documents.
- SAVE-5 Server snapshots: compaction to DO SQLite on idle and on last disconnect; auto version every 10 minutes of active editing.

### 3.6 History (HIST)
- HIST-1 Undo/redo covers every document change. Drag, resize, rotate, slider scrub and typing bursts are each one step. An AI run is one step.
- HIST-2 Selection is restored on undo/redo. In multiplayer, undo only reverts your own changes.
- HIST-3 Over 500 steps with no measurable slowdown. Verify: bench and e2e.

### 3.7 AI (AI)
- AI-1 Entry points: chat dock in the editor, inline "Ask" bar on a selection (Mod+I), prompt box on the dashboard ("Describe what to make"), slash commands.
- AI-2 Capabilities in Design: generate from prompt (4 distinct variants), edit selection, restyle with brand kit, resize/reflow to other formats, critique and fix, rewrite copy, translate, generate image, remove background, explain a design choice.
- AI-3 Live: plan card first, then ops stream onto the canvas as the model writes them, then a result card with Undo. Stop at any time; resume after reload; checkpoint per user message with "restore to before this".
- AI-4 Human in the loop: approval cards (before/after thumbnails) for deletes, bulk changes over 30 nodes, brand kit writes, final-quality image generation, publish and paid actions.
- AI-5 Context: selection chips, @mentions of layers, image attachments, brand kit, recent preferences.
- AI-6 Quality: a deterministic lint runs after every apply (overflow, overlap, contrast, off-page, minimum font size, missing font, low-res image); opt-in vision critique loop with a hard cap of two rounds.
- AI-7 Non-determinism by design: variants come from different style directions and template seeds. No scripted demo flows, no hardcoded example conversations, no regex wizards.
- AI-8 Skills (SKILL.md) loaded on demand; brand kit memory; user-visible, editable preference memory.
- AI-9 Cost: router on nano class, worker on mini class; quotas per user per day; usage visible to the user.
- AI-10 Bring your own: API keys (encrypted), OpenRouter OAuth, per-workspace model role overrides, MCP server for external agents; desktop ACP client and Ollama (Phase 9).
- AI-11 Evals: golden briefs scored by code in CI (replay mode) and on demand (live mode, budgeted).

### 3.8 Templates and content (TPL)
- TPL-1 At least 60 design templates across at least 10 formats by the end of Phase 1 polish (20 at M1). Authored as code using the same layout primitives the AI uses, themeable, brand-kit aware. Status 2026-12-11: 60 templates across 11 formats (square, portrait, story, slides, a4, banner, thumbnail, poster, invite, card, cover), restyle by palette and brand kit (colours and two faces, kept in the browser until accounts sync it; logos with uploads) done.
- TPL-2 Thumbnails drawn by the engine in the browser on first view and cached per session (no build step, always match the editor); template search by text and (Phase 2) embeddings.
- TPL-3 "Save as template" for users and workspaces.
- TPL-4 Fonts, icons and illustrations only under OFL, MIT, ISC, Apache or CC0, recorded in `packages/templates/LICENSES.md`.
- TPL-5 India first (owner decision 2026-12-11): prices in rupees, Indian occasions (Diwali, Onam, Pongal, Ganeshotsav, Durga Puja), menus, shop sales and ward election or civic banners, in Hindi, Marathi, Tamil, Telugu, Kannada, Malayalam, Bengali, Gujarati and Punjabi as well as English. Every text run falls back per character to fonts covering the rupee sign and each Indian script, identically on canvas, in the editor overlay and in SVG and PDF export. Political templates use made-up candidates, wards and symbols, never a real party, person or symbol.
- TPL-6 Design language (2026-12-11): every template and agent edit follows one set of palettes with roles, type pairings per script, a type scale and twelve house rules; each template carries a look (editorial, bold, minimal, playful, traditional, corporate, retro, luxury, civic), no look exceeds a quarter of the catalogue and every template passes lint with no errors. Details: `research/14-design-language.md`.

### 3.9 Slides (SLD), Docs (DOC), Sheets (SHT), Image (IMG), Video (VID), Sites (SITE)
Detailed scope per module is in section 11 and the research files 04, 05 and 10. Shared requirements: same workspace, same agent with a per-module tool pack and skills, same design system, same export dialog, and same sync and history guarantees.

### 3.10 Marketing (MKT)
- MKT-1 Pages: `/`, `/pricing`, `/templates` (prerendered gallery), `/templates/$slug`, `/changelog`, `/privacy`, `/terms`.
- MKT-2 Landing page per section 9. Lighthouse mobile 95 or more, LCP under 1.5 s, CLS 0, first-load JS under 120 KB gzip.
- MKT-3 SEO: titles, descriptions, OG images (generated), sitemap, robots, FAQ JSON-LD.

### 3.11 Design system (DS), accessibility (A11Y), desktop (DESK), billing (BILL)
- DS-1 Tokens and six themes in light and dark per section 8; internal `/app/_design` route showing every primitive in every theme and mode; contrast tests in CI.
- A11Y-1 WCAG 2.2 AA; keyboard access to all chrome; reduced motion honoured; screen-reader labels for tools; canvas has an accessible layer tree.
- DESK-1 Tauri v2 app for macOS, Windows and Linux with offline mode, file open/save, local models (Phase 9).
- BILL-1 Credits ledger, plans, usage-based AI billing (Phase 10).

---

## 4. Stack decisions

Research references: 08 engine, 09 agents, 11 platform, 06 landing, 07 design system, 10 modules, 05 media, 04 slides.

| Area | Decision | Rejected, and why | Ref |
|---|---|---|---|
| Web framework | Next.js 16 App Router, one app `apps/web`. Marketing pages are server components (static, prerendered). The editor is a client component loaded with `next/dynamic` and `ssr: false`; the engine runs outside React. Desktop later loads the deployed app or a static export of the app routes | TanStack Start (owner prefers Next; Next is fast and Vercel-native). Astro + separate SPA: two toolchains | 11, 06 |
| Hosting | Zero cost. `apps/web` (UI and API) on Vercel Hobby, preview deploy per pushed milestone via Vercel CLI or MCP. `apps/sync` and `apps/agent` on Cloudflare Workers Free plan using Durable Objects with SQLite storage only; snapshots live in DO SQLite for now. No Queues, Containers, paid R2 or Hyperdrive unless confirmed free (see `research/12-cloudflare-free-tier.md`) | All-Vercel: no Durable Objects for sync and agent. Any paid product | 11, 12 |
| API | Hono mounted in a Next route handler at `apps/web/src/app/api/[[...route]]/route.ts` (Node runtime), typed `hono/client` RPC. No separate API Worker | Separate Worker (extra deploy and CORS for no gain at this scale); Hono inside a Next catch-all with untyped controllers (old app) | 11 |
| Database | Neon free tier Postgres via the Vercel Marketplace for production, Drizzle ORM, pgvector. PGlite for tests and local | MongoDB + Prisma: whole-document blobs, no joins or transactions for billing and orgs | 11 |
| Auth | Better Auth with organization, passkey, anonymous, magic link, Google, GitHub | Clerk (per-MAU cost, extra hop), WorkOS (enterprise only) | 11 |
| Document model | Own schema in `packages/schema`: flat node map, `parentId` + fractional index, zod-validated, `schemaVersion` with migrations | Fabric JSON (unversioned, engine-owned) | 08 |
| Canvas engine | Own Canvas2D scene-graph renderer, worker-ready, rbush hit testing, DOM overlay for text editing. Fallback A: vanilla Konva (not react-konva). Upgrade path: CanvasKit behind the same `Renderer` interface | Fabric 5/7 (owns state, snapshot undo), tldraw (production licence key), Pixi (weak design text), Polotno (commercial lock-in) | 08 |
| CRDT and sync | Yjs; `y-indexeddb` local durability; `y-partyserver` Durable Object per document; DO SQLite update log and snapshots (R2 only if confirmed free), Postgres metadata | Hocuspocus (needs long-running Node), Liveblocks (per-MAU, couples agent), Pusher (delete), Loro (keep as option if tree-move matters) | 08, 10, 11 |
| Undo | `Y.UndoManager`, explicit transaction grouping, selection in stack item meta | Whole-document snapshots (current bug source) | 08 |
| Agent runtime | Cloudflare Agents SDK + `@cloudflare/think` (pinned, wrapped) on AI SDK 7, one Durable Object per thread, WebSocket, resumable streams, approvals, scheduling, MCP | Mastra, LangGraph, OpenAI Agents SDK, Claude Agent SDK, eve: heavier or wrong runtime for a per-document realtime agent | 09, 02 |
| Models | Role map in config, free tiers first. Router, worker and critic default to Google Gemini API free tier (`google:gemini-2.5-flash-lite`); fast role on Groq free tier. Paid fallback is the Vercel AI Gateway key (team budget capped at 5 USD per month) with cheap models: `gateway:openai/gpt-5-nano`, `gateway:openai/gpt-5-mini`, `gateway:google/gemini-2.5-flash-lite`, images `gateway:bfl/flux-3-image-klein`, embeddings `gateway:openai/text-embedding-3-small`. Azure OpenAI is optional. Role strings: `google:<model>`, `gateway:<provider>/<model>`, `groq:<model>`, `mock` | One model for everything (old app and Presenton) | 09 |
| Chat UI | AI SDK UI message parts rendered with AI Elements components, fully re-skinned to our tokens | CopilotKit (own runtime), assistant-ui (second abstraction) | 09 |
| Client state | zustand vanilla store for editor UI state; tiny node store with per-id listeners for the document read model; TanStack Query with IndexedDB persistence for server data | Redux, MobX, React state mirroring canvas state | 08 |
| Styling | Tailwind 4 with `@theme`, shadcn (Radix) primitives re-skinned, OKLCH tokens | Untouched shadcn defaults | 07 |
| Type and icons | Geist Sans and Geist Mono everywhere; Instrument Serif only as marketing display; Lucide at 1.5 stroke | Satoshi/General Sans (licence terms), Phosphor/Hugeicons (second visual voice) | 07, 06 |
| Motion | Marketing: `motion` (useScroll + spring into `--p` per scene, in-view reveals) and Lenis smooth scroll, both off under reduced motion; app: `motion` with `LazyMotion` for micro-interactions | GSAP until the owner accepts its licence (clause against competing visual builders) | 06 |
| Docs module | Tiptap 3 core (MIT) + y-prosemirror; our own AI, comments and versions; `docx` export, `mammoth` import | Tiptap Pro add-ons (paid), Lexical (smaller ecosystem for our needs) | 10 |
| Sheets module | Time-boxed spike: Univer OSS core vs Glide Data Grid + IronCalc (WASM); ExcelJS + SheetJS CE for XLSX; ECharts | HyperFormula (GPL or commercial), Handsontable (commercial) | 10 |
| Slides export | `pptxgenjs` for PPTX; PDF from our own display-list writer (jsPDF + svg2pdf, fonts embedded) on the client, Cloudflare Browser Rendering as server fallback | Presenton's closed export binary | 04, 08 |
| Image and video | WebGL2 compositor in a worker behind the same `Renderer` interface; mediabunny + WebCodecs for decode/encode; OPFS media cache; local background removal with a permissively licensed model (verify weights licence) | Remotion in the client (licence and model), Etro (GPL), `@imgly/background-removal` (AGPL) | 05 |
| Site builder | v1 Puck (MIT) JSON blocks built from our components, static publish to R2; v2 code-backed in a sandbox (Onlook-style) | WebContainers (commercial licence required) | 10 |
| Desktop | Tauri v2 loading the SPA build; Electron fallback if system webviews lack WebGPU/WebCodecs | Electrobun (young) | 11 |
| Billing | Polar (merchant of record) or Stripe behind `packages/billing`, Phase 10 | | 11 |
| Tooling | pnpm, Turborepo, Biome, TypeScript strict (latest stable; use the native TS 7 compiler if all tooling accepts it), Vitest (incl. browser mode), Playwright, `@cloudflare/vitest-pool-workers` | ESLint + Prettier (slow, two configs) | 11 |
| Email, analytics, errors | Resend + React Email, PostHog, Sentry | | 11 |

---

## 5. Architecture

### 5.1 System

```
Browser or Tauri webview
  apps/web (Next.js 16 App Router, Vercel Hobby)
    marketing pages: server components, prerendered, small client islands
    editor route: client component via next/dynamic ssr:false, lazy chunk per module
      packages/engine: doc store, commands, layout, renderer, tools
        Y.Doc  <->  y-indexeddb (local durability)
        sync provider  ==WSS==>  DocRoom DO (apps/sync)
      chat dock, client tools  ==WSS==>  Agent DO (apps/agent)
      TanStack Query (IDB persisted)  ==HTTPS RPC==>  /api on the same origin

Vercel (apps/web, Node runtime)
  Hono at src/app/api/[[...route]]/route.ts
    auth (Better Auth), workspaces, documents meta, uploads, templates,
    search, share links, ws tickets, webhooks
  Neon free Postgres (Drizzle) | PGlite locally

Cloudflare Workers Free plan (Durable Objects with SQLite storage only)
  apps/sync Worker
    DO DocRoom (y-partyserver): one per document. SQLite update log,
       compaction alarm, snapshot in DO SQLite, presence (awareness), role check per message
  apps/agent Worker (Agents SDK)
    DO ArtureAgent (Think): one per thread (thread belongs to a document).
       model calls via role map (Gemini and Groq free tiers, AI Gateway fallback),
       server tools, skills, usage meter, approvals
    McpAgent at /mcp: our tools for external agents (OAuth)
```

### 5.2 Monorepo

```
apps/
  web/          Next.js 16: marketing, auth pages, editor shell, module routes, Hono API, Better Auth
  sync/         Cloudflare Worker: DocRoom Durable Object (y-partyserver)
  agent/        Cloudflare Worker (Agents SDK): ArtureAgent DO, tools, skills, model.ts, MCP server
  desktop/      Tauri v2 shell (Phase 9)
packages/
  schema/       document types, zod schemas, Op union, ids, fractional index, migrations (no runtime deps besides zod)
  engine/       doc store, commands, layout, renderer (Canvas2D), interaction tools, text, history, export
  ui/           tokens.css, themes.css, re-skinned primitives, icons, app chrome pieces
  db/           Drizzle schema, migrations, query functions
  (created when needed: sync client, editor shell, ai-client, templates, auth, config)
evals/          golden briefs, scorers, runner, results
fixtures/ai/    recorded model responses for replay tests
tools/promo/    optional Remotion project for marketing videos (dev-time only, never shipped)
```

Planned later packages: `sync` (Yjs binding, IndexedDB persistence, partyserver client, save-state machine), `editor` (React shell for design and slides), `ai-client` (chat dock, part renderers, client tools), `templates` (templates as code, manifests, thumbnail script), `auth` (Better Auth config if shared beyond web), `config` (tsconfig and biome presets).

Dependency rules (enforced by a lint script): `schema` imports nothing internal. `engine` imports only `schema`. `db` imports only `schema`. `sync` imports `schema` and `engine`. `editor` and `ai-client` import `engine`, `sync`, `ui`, `schema`; `ai-client` also imports `assets` and `templates` for the design tools. `ai-client/tools` (schemas and system prompt only) is what the agent Worker imports. `ui` imports nothing internal. Apps import packages; packages never import apps. `engine/ops` and `engine/layout` stay DOM-free so they run in Workers (headless agent edits, evals, thumbnails).

### 5.3 Data model (Postgres)

Start from the Drizzle sketch in `research/11-platform-stack.md` section 5 and extend:

| Table | Purpose |
|---|---|
| Better Auth tables | user, session, account, verification, passkey, organization (= workspace), member, invitation |
| `folders` | id, workspace_id, parent_id, name, created_at |
| `documents` | id, workspace_id, folder_id, kind (design, deck, doc, sheet, image, video, site), title, meta jsonb (page size, page count), head_rev, thumb_key, starred_by (separate table), trashed_at, updated_at, search tsvector |
| `document_snapshots` | document_id, rev, r2_key, bytes, kind (auto, named, pre-ai, export), name, created_by, created_at |
| `shares` | document_id or folder_id, token_hash, role, expires_at, created_by |
| `assets` | workspace_id, r2_key, mime, bytes, width, height, sha256 (unique per workspace), embedding vector |
| `brand_kits` | workspace_id, name, colors jsonb (with roles), fonts jsonb, logos (asset ids), voice text, rules text |
| `templates` | kind, slug, title, tags, format, snapshot_key, thumb_key, published, embedding, source (code, user, workspace) |
| `agent_threads` | document_id, user_id, title, do_id, updated_at |
| `agent_memory` | user_id or workspace_id, fact, source, created_at (user-visible, editable) |
| `api_keys` | workspace_id, provider, ciphertext, iv, last4, created_by (BYOK, envelope encrypted) |
| `usage` | append-only ledger: workspace_id, user_id, kind, model, tokens_in, tokens_cached, tokens_out, usd_micros, ref unique |

Every query is scoped by workspace membership. Indexes as in research 11; FTS via generated `tsvector` and `pg_trgm` on title.

### 5.4 Document lifecycle

Open: route loads document meta from the persisted query cache, the engine opens the Y.Doc from IndexedDB and paints immediately, then the sync provider connects to DocRoom and merges. With no local copy, the client fetches the latest snapshot from DocRoom and then tails updates.

Edit: tool interaction writes to a preview overlay only; on pointer-up a single `transact(label, fn, 'local')` runs through `engine/commands`; the Yjs update is batched to IndexedDB (50 ms) and sent over the socket; DocRoom appends to SQLite; an alarm compacts and writes the snapshot to DO SQLite (R2 only if confirmed free) and updates `documents.head_rev`; the client renders a 480 px WebP thumbnail in a worker on idle and uploads it.

AI edit with the editor open: the Agent DO streams a `tool-apply_ops` call; the client parses partial input incrementally and applies each complete op on arrival with origin `ai:<runId>` inside one open undo capture window; it returns `{ txId, applied, errors, lint, outline }`; the loop continues; run end closes the window, giving one undo step.

AI edit with no editor open (MCP, scheduled jobs): the Agent DO connects to DocRoom as a Yjs peer and calls the same pure `applyOps`. Text measurement there uses font metric tables (no canvas); the next client to open the document re-lays out text and commits corrected heights once.

### 5.5 Agent turn lifecycle

Browser mints a turn id, sends the message with context (selection ids, attachments, document outline version). The Agent DO runs `beforeTurn` (auth, quota, moderation, pinned skill by document kind), the router classifies, and the worker loop runs with an eager tool set of at most 10 tools. Parts stream back over the WebSocket. Usage is metered on finish and written to SQLite and then to the Postgres `usage` ledger. Stop aborts the model call and closes the capture window. Reconnect resumes the stream.

### 5.6 Auth on sockets

Cookie session on the app domain. For DocRoom and Agent sockets the client requests a ticket from `POST /api/ws-ticket`, minted by the Next API (Hono route in `apps/web`; HMAC-signed with `WS_TICKET_SECRET`, 60 s, user id, document id, role). The `sync` or `agent` Worker verifies the ticket on upgrade and forwards to the DO with verified headers. The DO checks role on every message (viewers cannot send updates) and re-validates after hibernation wake using the stored expiry.

---

## 6. Engine spec (`packages/engine`, `packages/schema`)

Full rationale and the TypeScript schema: `research/08-canvas-engine-sync.md` sections 3 to 8. This section fixes the decisions.

### 6.1 Schema
- Use the `Doc`, `Node` variants, `Paint`, `Stroke`, `Effect`, `TextRun` and `Asset` types from research 08 section 8.1 as the starting contract. Add `role` (semantic tag such as `title`, `cta`, `logo`) and `bind` (path back to semantic content, used by slides) to the base node.
- Geometry is parent-local px at 1x; rotation in degrees around the centre.
- Children are derived from `parentId` plus fractional `index`; never stored as arrays.
- In Yjs: `nodes: Y.Map<id, Y.Map>`, atomic props as plain values, arrays such as `fills` and `runs` as single JSON values (last writer wins per prop).
- `schemaVersion` with idempotent migrations run on load as an untracked transaction. Old clients refuse newer major versions.
- Ship zod schemas, a JSON Schema export (for model tool definitions) and test vectors in `packages/schema/tests/vectors/`.

### 6.2 Commands (single write choke point)
- `transact(label, fn, origin)` wraps every document write. Only `engine/commands` may call `ydoc.transact`.
- Commands: create, update, delete (cascade), move (reparent, cycle-checked), reorder, group, ungroup, align, distribute, duplicate, paste, setText, setFills, applyTemplate, applyOps.
- Invariants enforced here: minimum sizes, valid parents, locked nodes untouched, group bounds recomputed as derived data, auto-layout re-flow.

### 6.3 Ops (the agent and MCP contract)
- Op union from research 08 section 8.2 (`create`, `update`, `delete`, `move`, `reorder`, `text`, `batch`) extended with the layout primitives from research 09 section 4: frames carry `layout {mode: row|col|grid|stack, gap, padding, align, cols}`, sizes accept `hug`, `fill` or a percentage, text uses style roles from the type scale (`display`, `h1`, `h2`, `body`, `caption`, `button`), colours accept brand tokens (`brand.primary`) or hex, `color: 'auto'` picks a contrast-safe text colour. Raw x/y only through an explicit `absolute` escape hatch.
- Ids from the model use `tmp_` aliases mapped to real ids by `applyOps`, so later ops in a stream can refer to nodes created earlier.
- `applyOps(doc, ops, { origin, partial })` is pure and DOM-free: validate with zod, `settle` (ids exist, not locked, fonts available or substituted, assets exist, inside page, minimum font size), apply in one transaction per micro-batch, return `{ applied, errors[{index, message}], createdIds }`.
- `lint(doc, scope)` is pure: overflow, overlap, contrast below 4.5:1, off-page, tiny text, missing font, image upscaled beyond 1.5x. Used after every AI apply and by the critique tool.
- `outline(doc, scope)` returns a compact view for the model: id, type, role, name, bbox, text snippet, key style tokens. Never the full JSON.

### 6.4 Layout
Pure layout pass: auto-layout frames (row, column, grid, stack), constraints, text auto-size (width, height, fixed). Results that must persist (text height) are written once per transaction by the committing client only. Text layout memoised by (runs hash, width, fonts-ready version).

### 6.5 Renderer
- `Renderer` interface: `render(scene, viewport, target)`, `hitTest(point)`, `readback(rect, scale)`. First backend: Canvas2D. Scene compiles to a display list consumed by the Canvas2D backend, the SVG writer and the PDF writer, which keeps export identical to what is on screen.
- Two stacked canvases: content and overlay (selection, handles, guides, cursors, AI working outlines). DOM layer above both for text editing and HTML affordances.
- One rAF loop with a dirty flag; idle means zero work. Viewport culling; per-node bitmap caches for expensive nodes (text, shadows, blur, filtered groups) keyed by prop hash; bake non-selected content into a bitmap at drag start.
- rbush spatial index for hit testing and marquee; precise tests per shape; `Path2D` for paths.
- Images: `createImageBitmap` with resize in a worker, mip LRU keyed by (asset, size bucket), proxy while zooming.
- Fonts: `FontFace` loading per used face, `await face.load(text)` before layout, relayout on load events, never commit auto-size results before fonts are ready.
- Device pixel ratio changes handled by a resize observer; backing store capped at 3x and at platform canvas size limits.
- Keep the renderer free of DOM dependencies so it can move to an `OffscreenCanvas` worker later without a rewrite.

### 6.6 Interaction
- Plain TypeScript tool state machine (select, frame, shape, text, hand, zoom; pen later) receiving pointer and keyboard events directly. React never handles canvas pointer events.
- Drag, resize, rotate and scrub write to `ui.preview` (a `Map<id, Partial<Node>>`); the renderer composes base plus preview; pointer-up commits one transaction.
- Snapping: edges, centres and equal spacing within 4 screen px, red guide lines; alt disables.
- Text editing: a Tiptap editor positioned over the node with a CSS transform that matches zoom; commits runs on blur or at idle; IME safe; Mod+Z routes to the text editor while it has focus.
- Clipboard: internal format as JSON in `text/html` with a data attribute plus a plain-text fallback; OS image, SVG and text paste supported.

### 6.7 History and persistence
- `Y.UndoManager` over `nodes` with `trackedOrigins = {'local', 'ai:*'}`, `captureTimeout: 0`, explicit `stopCapturing()` per transaction; selection stored in stack item meta and restored on pop (filtering ids that no longer exist).
- AI run: open a capture window for the run; nodes touched by the run are locked for user edits until the run ends.
- Typing merges into one step until 1 s idle or a caret jump.
- Persistence and save-state machine per SAVE requirements; `navigator.storage.persist()` requested; unsynced changes warned on unload.
- Also write `doc.toJSON()` alongside binary snapshots in R2 as a debuggable escape hatch.

### 6.8 Export
- Raster: the Canvas2D renderer at 1x to 4x (PNG, JPG, WebP, transparent PNG and WebP), scale capped below browser canvas limits; several pages download as one zip (fflate). A worker and tiling come later if large pages need them.
- SVG: dedicated writer from the node tree using the same text layout as the canvas (text as `<tspan>`, fonts and images embedded as data urls, gradients and shadows as svg defs).
- PDF: vector writer on pdf-lib (MIT); text is drawn as glyph outlines from fontkit (MIT, reads our variable WOFF2 files at the run's weight) with an invisible Helvetica text layer on top, so it looks exactly like the canvas and is still searchable and selectable; gradients, effects and images are rasterised per node at up to 3x. Multi-page. Real embedded subset fonts replace the outlines when fontkit's subsetter handles variable instances.
- PPTX: `pptxgenjs` mapping nodes to native objects; unsupported effects rasterised per node.

### 6.9 Spike gate (first task of Phase 1, time-boxed to 2 agent-days)
Run these spikes in `packages/engine/spikes/` and record numbers in PROGRESS:
1. Rich-text layout with mixed runs plus Devanagari and Arabic, compared to a DOM reference by pixel diff.
2. 5,000-node document: pan and zoom at 60 fps or better on a mid-range laptop; dragging one node in a 2,000-node document costs under 4 ms of script per frame.
3. Yjs plus IndexedDB with 2,000 nodes and 100,000 edits: p95 write under 10 ms, cold load under 300 ms.
4. AI run grouping: 40 streamed ops undo in exactly one step with selection restored.
5. Vector PDF with embedded fonts opens in Chrome, Preview and Acrobat with selectable text.
If spike 1 or 2 fails, switch the renderer backend to vanilla Konva behind the same `Renderer` interface and record the decision.

---

## 7. AI agent spec (`apps/agent`, `packages/ai-client`)

Detailed research: `research/09-ai-agents.md` (stack, routing, costs, BYO), `research/02-agent-patterns-from-local-repos.md` (turn structure, skills, cards, discipline), `research/03-onlook-opendesign.md` (tool taxonomy, event log, checkpoints), `research/04-presentations.md` (slides pipeline).

### 7.1 Runtime
- `ArtureAgent extends Think` (Cloudflare Agents SDK), one Durable Object per thread. Pin `agents`, `@cloudflare/think`, `@cloudflare/ai-chat`, `ai` and providers to exact versions. Wrap the SDK behind `apps/agent/src/runtime.ts` so a fallback to `AIChatAgent` or an AI SDK `ToolLoopAgent` in a Hono route is a one-file change.
- Folder map (from the owner's reference pattern): `src/index.ts` (fetch, auth, route), `src/agent.ts` (wires only), `src/turn/` (before-turn pipeline, router, budgets), `src/tools/` (one file per tool), `src/skills/` (SKILL.md folders), `src/model.ts` (the only file that names a provider), `src/pricing/`, `src/moderation/`, `src/history/`, `src/logging/`, `src/mcp/` (server and lazy client connectors). Tests in `apps/agent/tests/` mirror `src/`.
- Zod 4 everywhere in the monorepo (Think requires it).

### 7.2 Models and routing
- Roles from config: `router`, `worker`, `critic`, `pro`, `image`, `embed`, `fast`. Values like `azure:<deployment>`, `openrouter:<model>`, `google:<model>`, `workersai:<model>`. BYOK and workspace overrides replace roles. All calls go through Cloudflare AI Gateway (logs, caching, retries, fallbacks).
- Turn ladder:
  - L0, code only, zero tokens: slash commands and trivial intents (undo, delete, align left, bring forward) map to ops directly.
  - L1, router (nano class, structured output, target under 400 ms): `{ intent: chat|edit_small|edit_large|generate|critique|image|question, targets, wants_variants, needs_vision }`.
  - L2, worker (mini class, reasoning minimal or low) with step caps: 8 for edits, 20 for generation.
  - L3, observe: every `apply_ops` result carries the deterministic lint report, so the model fixes its own overflow and contrast issues without vision.
  - L4, critique (opt-in, or automatic for `generate`): `snapshot` at 1024 px JPEG, critic returns `{ score, issues[{nodeId, kind, fix}] }`, at most two revise rounds.
  - Variants: for generate, four parallel workers with different style directions and template seeds; thumbnails rendered client-side; the user picks; the others are discarded.
  - Escalation to `pro` only on explicit user toggle or after two failed critique rounds.
- Reasoning models ignore temperature; vary output through style direction, retrieved templates and seeds, not sampling knobs.

### 7.3 Tools (eager set stays at 10 or fewer)
Client-executed (run in the browser against the live document, results returned to the DO):
- `read_doc({ ids?, depth, include })` returns the outline.
- `apply_ops({ label, ops[] (max 60) })` returns `{ txId, applied, errors, lint, outline }`.
- `snapshot({ target?, maxPx })` returns an image part plus lint.
- `ask_user({ question, options[] (max 6, one marked recommended) })` renders a choice card; the answer becomes the tool output.
- Built (2026-12-11): `apply_palette({ id })` recolours the page by colour role; `design_kit({ query, script? })` returns palettes, pairings and pixel sizes for the page; `find_elements({ query })` searches the shape library with a use hint per shape; `add_element({ name, box, color })` places a shape as one undo step. Until `snapshot` exists, `read_doc`, `apply_ops` and `add_element` carry the lint issues.
Server-executed:
- `search_assets({ kind: template|icon|photo|font|palette, query, filters })` over pgvector and stock providers.
- `brand_kit({ action: get|set, patch })` where `set` requires approval.
- `generate_image({ prompt, aspect, quality: draft|final })` where `final` requires approval; results stored as assets.
- `remove_background({ assetId })`.
- Skill loaders from Think: `activate_skill`, `read_skill_resource`.
- Lazy integrations: `search_tools` and `execute_tool` for long-tail MCP connectors (Unsplash, Google Drive, Notion, Figma import). Search returns live tool names and schemas only; execute rejects unknown names.
Approval policy uses AI SDK 7 `toolApproval`: auto for small non-destructive applies; user approval for deletes, more than 30 nodes, brand kit writes, final image generation, publish, export to third parties and anything billed.

### 7.4 Skills
- Format: `src/skills/<id>/SKILL.md` with YAML `name` and `description` (job, trigger phrases and at least one "do not use for X (other-skill)"), body with capability table, execution protocol naming real tools, output contract; long material in `references/*.md`. Body under 1,500 tokens.
- Phase 2 set: `design-generate`, `design-edit`, `brand-kit`, `layout-and-spacing`, `typography`, `color`, `resize-reflow`, `critique`. Later: `deck-generate`, `deck-edit`, `doc-writer`, `sheet-analyst`, `image-edit`, `video-cut`, `site-builder`.
- The document kind pins its skill (a design document pins `design-*`), so the model does not route between modules on every turn.
- A contract test locks tool names referenced by each skill.

### 7.5 Prompt and cache layout
Order: static system prompt, static tool schemas (sorted, never reordered), skill index, brand kit (changes rarely), document outline, conversation, volatile tail (selection, time, snapshot). Nothing volatile before the tail. `prompt_cache_key` = workspace id. Ceiling test: system prompt plus tool schemas plus skill index under 6,000 tokens (the owner measured a 2x to 13x cost blowup from a 27k-token prefix in a previous project). Compaction with the router model at 60 percent of the window; op logs referenced by `txId`, never pasted.

### 7.6 Retrieval and memory
- Templates, icons and photos captioned once by the router model through the Azure Batch API (50 percent cheaper), embedded and stored in pgvector. Retrieved templates are used as structural seeds ("fill these slots"), which is the single biggest quality and cost win.
- Brand kits are structured records injected after the static prefix. Preference memory: short facts extracted by the router model ("prefers no gradients"), visible and editable in settings, top-k retrieved.

### 7.7 Chat and canvas UI
- Parts: `text`, `reasoning` (collapsed, shimmer label while streaming), `tool-*` with states `input-streaming`, `input-available`, `approval-requested`, `output-available`, `output-error`, `output-denied`, and typed data parts `data-plan`, `data-opsApplied`, `data-usage`, `data-suggestions`.
- Components: message, plan card (steps with live checks), tool step chip ("Edited 12 layers", Undo), approval card (before/after thumbnails), variants grid ("Use this"), ask-user card (options, recommended badge, "something else" goes to the composer), suggestions chips, usage meter, stop, error with reference id, "restore to before this message".
- On canvas: an AI cursor chip that moves to the node being edited, a thin signal-colour outline and a "working" badge on frames the agent is touching, highlight of touched nodes when hovering a tool step.
- Composer: selection chips, @layer mentions, image attach, model badge (BYOK shows provider), Enter to send, Shift+Enter newline, Esc to stop.

### 7.8 Quotas, metering, tracing
- Usage per step from `onFinish` (input, cached input, output) into DO SQLite and the Postgres ledger. Free plan daily turn quota enforced in `beforeTurn` with a typed `data-quota` part.
- One turn id from the browser to the root span; Langfuse or OpenTelemetry export optional and off without keys. Messages scrubbed of emails and long digit runs before tracing.
- Online quality signal: undo rate of AI runs, stored per turn.

### 7.9 Evals (`evals/`)
- 30 golden briefs to start (poster square, story vertical, thumbnail, flyer, business card, quote post, event invite, sale banner, Indian festival greetings, resume-style one-pager) with fixtures (empty page, one image, messy layout, brand kit present).
- Scorers in code: ops valid, all text inside bounds, contrast at least 4.5, brand fonts and colours used when a kit exists, node count in range, no ops on locked nodes, variants differ (perceptual hash distance).
- Modes: `pnpm eval` replays fixtures (CI, free); `pnpm eval:live` runs each brief 3 times with a spend cap and writes `evals/results/<date>.md`. Optional LLM judge on rendered PNGs, position-swapped pairwise against the previous baseline.

### 7.10 MCP server and bring-your-own
- `McpAgent` at `/mcp` (streamable HTTP, OAuth through our auth). Tools: `list_documents`, `read_doc`, `apply_ops`, `render_snapshot`, `search_templates`, `export`. MCP edits flow through the same `applyOps` and appear live in any open editor. This is how Claude Code/Desktop, Cursor, Codex, Gemini CLI and OpenClaw users bring their own subscription: they connect to us; we never see their tokens.
- BYO matrix (details in research 09 section 3):

| Option | Web | Desktop | When | Notes |
|---|---|---|---|---|
| BYOK API keys (Azure, OpenAI, Anthropic, Google, OpenRouter) | yes | yes | Phase 2 | envelope-encrypted in `api_keys`; per-workspace role overrides |
| OpenRouter OAuth (PKCE) | yes | yes | Phase 2 | user pays OpenRouter directly |
| Our MCP server for external agents | yes | yes | Phase 2 | the safe way to use Claude/ChatGPT/Gemini subscriptions |
| Ollama / LM Studio local | partial | yes | Phase 9 | small models; tool calling quality varies |
| ACP client (Agent Client Protocol) spawning user-installed agents (Gemini CLI, Codex, Claude Code adapter, Cursor agent where available) | no | yes | Phase 9 | our tools passed to the agent as an MCP server; agent authenticates itself; re-check each vendor's terms before shipping |
| Proxying consumer subscription logins (Claude Pro/Max, ChatGPT, Gemini) through our servers | never | never | | violates provider terms; do not build |

---

## 8. Design system (`packages/ui`)

Spec with copy-ready CSS: `research/07-design-system.md`. Decisions:
- Token layers: primitives (12-step neutral and alpha ramps per theme and mode), semantic roles (`--bg`, `--bg-subtle`, `--surface`, `--surface-raised`, `--border`, `--border-strong`, `--fg`, `--fg-muted`, `--fg-subtle`, `--accent`, `--accent-fg`, `--ring`, `--selection`, `--highlight`, status roles, `--canvas`, `--canvas-grid`), Tailwind mapping through `@theme inline`, shadcn names aliased so stock components work.
- Mode via `.dark` on `<html>`; theme via `data-theme` on `<html>`, persisted in localStorage and applied by an inline pre-paint script (no flash, marketing stays prerendered).
- Themes: Graphite (default, neutral cool), Paper (warm, echoes Reactive Resume), Ink (pure black dark), Slate (cool blue-grey), Cobalt (accent-tinted), Citron (warm neutral with lime highlight, derived from the owner's employer style-guide principles; no brand assets).
- Type: Geist Sans for UI and display, Geist Mono for numbers, ids and code, tabular numerals in all data. App body 13/20. Scale and rules in research 07 section 5. Marketing display adds Instrument Serif through `--font-display` (section 9).
- Density: controls 24/28/32/40, default 28; radius 4 for controls, 6 to 8 for containers, nothing over 12 in app chrome; hairlines first, shadows only on floating layers.
- Icons: Lucide, 14/16/20, stroke 1.5, `currentColor`; custom icons for gaps on the same grid.
- Motion tokens: 80/120/180/260/400 ms; `ease-out cubic-bezier(0.16,1,0.3,1)` for entering; no animation on direct manipulation (pan, zoom, drag).
- Editor geometry: left panel 240, inspector 280, rail 48, top bar 40, page strip, status 24, command palette 560 wide.
- Enforcement: lint bans raw hex, arbitrary Tailwind values and `rounded-xl`+ in `apps/web/src/app` and packages; contrast test loops every theme and mode (culori + apca-w3); `/app/_design` route renders every primitive in every theme and mode for visual regression.

---

## 9. Landing page and marketing site

Spec: `research/06-landing-page.md` section 5. Screenshots of rxresu.me were taken on the planning machine only; review the live site directly.

### 9.1 The look (decision)
The owner asked for a landing page that looks like rxresu.me and also for sharp monochrome. rxresu.me itself is warm paper with a moss-green accent and serif display type. Resolution:
- Take its structure and craft exactly: one scroll-driven story of pinned scenes; giant single-word section titles ("Design." "Slides." "Docs."); small mono captions (`02 / Slides`); a numbered scene nav in the header; the real product as the illustration; the same CTA text repeated in header, hero and closing; motion derived in CSS from one progress variable per scene, fed by Motion `useScroll` with a spring, Lenis for smooth scroll; SSR text hero. Palette: warm paper, ink type, one vermilion accent (decision 2026-12-10).
- Skin it in Graphite monochrome by default. Giant section words and the hero accent word use Instrument Serif (the RR signature) in ink; body and UI use Geist. One signal accent, equal to the editor's `--selection` blue, used only for AI edit outlines and the active scene dot.
- A small theme switch in the header shows off multi-theme: Graphite, Paper (the warm RR feel) and Ink. The owner can make Paper the default by changing one token.

### 9.2 Sections (in order)
1. Header: wordmark, scene nav (Design, Slides, Docs, Sheets, Video, Sites, AI) from 1240 px, Sign in, primary CTA "Start for free", theme switch.
2. Hero, pinned: headline of 8 words or fewer, one subline, CTA pair, and a prompt box ("Describe what to make") that deep-links into the app with the prompt. Below it the signature `MiniCanvas`: a DOM/SVG mock editor (rail, artboard, inspector, AI bar) driven by scroll progress. The prompt types in, an AI cursor glides to elements, layers appear, text swaps, an image cross-fades, a selection box snaps around each edit, then the artboard reflows into slide thumbnails. Interactive after first paint (drag 2 to 3 nodes, Replay button).
3. Proof strip: real numbers only (designs created, AI edits applied, templates) as odometer counters; if numbers are not real yet, a "built in the open" strip of the last four changelog entries.
4. Module showcase, pinned: giant word changes per module, caption, one sentence, and a live mini-UI per module showing one AI verb (Design: brand-consistent restyle across six frames; Slides: six thumbnails stream in; Docs: inline diff with Accept/Keep mine; Sheets: formula types in and a chart grows; Video: "remove silences" snaps clips; Sites: sections assemble and the viewport toggles to mobile). Tab rail jumps between modules. On mobile, unpinned, each plays once in view.
5. AI section: "Agents that edit, you approve": three numbered statements and a streaming proposal log beside a mini canvas; hovering a proposal highlights its target.
6. Bento, asymmetric 12-column (not three equal cards): collaboration cursors, brand kit reflow, templates marquee, export formats with a file-size odometer, keyboard shortcuts, open MCP/API code tab. Each cell has a live micro-demo, one headline and one line.
7. Templates gallery: two-row marquee of real template thumbnails (generated by our engine), opposite directions, paused off-screen and on hover; click opens the template in the app.
8. Testimonials only if real; otherwise omit the section.
9. Pricing teaser: three plans as flat rows split by hairlines, one filled CTA.
10. FAQ: 8 to 9 questions, plain `<details>`, identical FAQPage JSON-LD.
11. Closing CTA repeating the hero promise and CTA text.
12. Footer: oversized wordmark cropped at the bottom edge revealing on scroll, four link columns, status, theme switch, legal, version.

### 9.3 Motion and performance rules
- Scroll engine: `Pinned` (apps/web/src/marketing/scene.tsx) wraps a tall section with a sticky stage; Motion `useScroll` on the section, smoothed by `useSpring`, writes `--p` (0 to 1) to the stage and `landing.css` helpers (`ramp`, `window`, `show`, `draw`, `type`, `strike`, `tilt`) derive every effect from it. Lenis gives smooth wheel scroll with anchor links. Reduced motion pins `--p` at 1 and turns Lenis off.
- Entrances: opacity plus 12 px translate, 450 to 600 ms, `cubic-bezier(0.16,1,0.3,1)`, once, stagger 60 to 80 ms capped at six items. Hover 120 to 200 ms. Scrubbed layers get a 0.7 s transform transition to smooth wheel steps.
- Never: scroll-jacking, cursor trails, parallax on body text, motion on the LCP element, `filter: blur()` in scroll paths, backdrop blur on touch or Firefox.
- Reduced motion: `--p = 1` everywhere, pinned scenes collapse to one viewport, marquees stop, demos show their final frame.
- Background: CSS dot grid masked radially at the top, SVG noise grain at 4 to 6 percent opacity, desktop-only dark-mode cursor glow at 6 percent. All `aria-hidden`.
- Budgets: client islands under 40 KB gzip each, first-load JS under 120 KB, fonts self-hosted with size-adjusted fallbacks, every image with dimensions, AVIF/WebP, LCP element is the headline text.
- Product shots come from our own running app via `pnpm shots` (Playwright at 2x), never stock art or device mockups. An optional 30 to 60 second promo video can be produced with Remotion in `tools/promo` (dev-time only; free under Remotion's licence for companies of three or fewer people, re-check before use).

### 9.4 Copy rules
Sentence case, plain and confident, concrete verbs. Hero 8 words or fewer. Banned words: revolutionize, unleash, supercharge, seamless, cutting-edge, game-changer, elevate, effortless, magic, next-gen, unlock, empower. No exclamation marks, no emoji. Every claim must be true of the shipped product on the day it ships.

---

## 10. App surfaces

### 10.1 Routes

| Route | SSR | Purpose |
|---|---|---|
| `/`, `/pricing`, `/templates`, `/templates/$slug`, `/changelog`, `/privacy`, `/terms` | prerendered | marketing |
| `/sign-in`, `/sign-up` | SSR | auth (single form with methods) |
| `/app` | client | home: prompt box with kind and size presets, recent, templates rail |
| `/app/f/$folderId`, `/app/starred`, `/app/trash`, `/app/search` | client | workspace browser |
| `/app/d/$docId` | client | editor, module chunk loaded by `kind` |
| `/app/settings/{profile,workspace,members,brand,ai,appearance,billing}` | client | settings (AI: BYOK, model roles, memory; appearance: theme and mode) |
| `/app/_design` | client, dev and preview only | design system gallery |
| `/s/$token` | data-only SSR | shared view with OG image |

### 10.2 Dashboard (rewritten after the 2026-12-09 review, see 2.1)
References: Canva home, Figma file browser. Max content width 1440, 32 px gutters, no dead zones.
1. **Top bar**: search field (opens the command palette, Mod+K), Import button, New button (menu of every kind), account avatar menu (profile, theme and mode, settings, sign out).
2. **Hero row**, two columns: left, a greeting and the prompt box "Describe what to make" with kind chips (Design, Slides, Doc, Sheet, Image, Video, Site) and size presets; submitting creates the document and starts the agent run there. Right, **Continue editing**: the last edited draft as a large engine-rendered thumbnail with title, size, edited time and Open.
3. **Create** row: one tile per capability (design, slides, doc, sheet, whiteboard, image edit, video, site, import a file, custom size), each with a drawn mini preview of that format, not an empty outline. Tiles for modules not yet built show "Soon" and open a short explainer.
4. **Templates** rail by format with real thumbnails rendered by our engine.
5. **Recent**: grid or list toggle, sort (edited, created, name), kind filter, context menu (open, rename, duplicate, star, delete), multi-select, virtualized.
6. **Import**: drop a file anywhere on the page (image, PDF, PPTX, DOCX, XLSX, MP4); unsupported kinds get a clear message.
7. **Sidebar** (240): workspace switcher, Home, Recent, Starred, Templates, Brand kit, Trash, then folders; bottom: usage meter and Settings. Theme controls are not in the sidebar.

### 10.3 Editor chrome
Top bar 40 px: menu, inline title, save state, presence, Share, Export, AI toggle. Left rail 48 px (Layers, Templates, Elements, Text, Uploads, Photos, Brand) with a 240 px panel. Canvas centre with a floating context toolbar above the selection and a zoom pill. Right: inspector 280 px, with the AI dock as a second tab or a split (Mod+J toggles). Bottom: page strip. Command palette Mod+K, Ask AI Mod+I, shortcuts `?`. Guest users can do everything; saving to an account is offered after the first meaningful edit.

### 10.4 Dialogs
Share (role, link, expiry, members), Export (format, scale, pages, transparent background, PDF flatten), Version history (list, preview, restore, name), Brand kit editor, AI settings.

---

## 11. Phases, milestones, dependencies

Agent-day sizes are rough, for ordering only. Detailed task checkboxes live in PROGRESS.md.

### Phase 0. Foundation (about 1 to 2 agent-days)
Deliverables: branch `rebuild`; old app removed after the salvage in section 18; pnpm + Turborepo + Biome + strict TS + Vitest + Playwright; `packages/schema` contract (types, zod, Op union, test vectors); `packages/engine` core (doc store over Yjs, single write path, `applyOps` with tmp ids and readable errors, history with one AI run as one undo step, outline, lint, Canvas2D renderer, hit test, 9 tests including a perf budget); `packages/ui` tokens, themes and fonts; `apps/web` Next.js 16 shell with landing, dashboard and a basic editor (client component, `ssr: false`) and the Hono API with Better Auth in a route handler; `packages/db` (Drizzle, PGlite locally, Neon in production); `apps/sync` and `apps/agent` Worker skeletons (agent answers with the mock model); `.dev.vars.example` per app; CI; README; NOTICE.md. Status: schema, engine core and ui tokens are built (2026-12-05); web, API, db and Workers are in progress.
Exit: `pnpm dev` works from a fresh clone; guest and email sign-in work locally (magic links printed to the console); theme and mode switch in the editor shell; CI green.

### Phase 1. Engine and design editor (about 6 to 9 agent-days, critical path)
Order: spike gate (6.9), then schema, commands and ops, then renderer and interaction, then sync and persistence, then editor chrome, then assets and export, then templates v1.
Exit (M1, "an editor you trust"): every ED and SAVE requirement except ED-11 rulers and ED-13 cursors UI; HIST requirements; 20 templates; perf budgets met; e2e suite green including the data-loss tests.

### Phase 2. Agent v1 (about 5 to 7 agent-days; can start after the schema contract with a fake engine host)
Deliverables: Agent DO with pinned runtime, model roles, router, client tools, chat dock UI with all part renderers, plan card, approvals, stop and resume, lint loop, skills (eight), brand kit, `search_assets` with pgvector, image generation, variants, quotas, tracing, evals in replay mode, MCP server (read, apply, snapshot), BYOK.
Exit (M2): "Make a poster for a Diwali sale at my bakery" yields four visibly different, on-brief variants; first plan visible under 1.5 s p50; first op on canvas under 3 s p50; any AI run undoes in one step; eval replay passes; live eval average at or above the threshold set from the first baseline.

### Phase 3. Landing, marketing site and dashboard polish (about 2 to 4 agent-days, parallel from Phase 0)
Needs only the tokens from Phase 0. MiniCanvas is a mock, so it does not wait for the engine. Product shots and template thumbnails are swapped in when Phases 1 and 2 land.
Exit (M3): every section in 9.2, all MKT requirements, Lighthouse and budget checks green in CI, reduced-motion and mobile verified by screenshots.

### Phase 4. Slides (about 4 to 6 agent-days; needs Phases 1 and 2)
Deck as a document kind on the same engine (16:9 pages); about 40 archetypes (zod schema plus 2 to 4 variant layout functions each) and theme generation; the pipeline and streaming events from research 04 section 10.3 with an outline gate; per-slide regenerate, change layout, rewrite and shuffle; present mode (fullscreen, keyboard, presenter notes, timer); PPTX and PDF export; import from doc or prompt.
Exit (M4): a 10-slide deck from a one-line prompt streams slide by slide with no overflow; PPTX opens editable in PowerPoint and Keynote.

### Phase 5. Docs (about 3 to 4 agent-days; needs Phase 0 and sync)
Tiptap 3 with Yjs; slash menu, blocks, tables, images, embeds of design frames and charts; AI: continue, rewrite selection, tone, summarise, outline to doc, with inline diff and Accept/Reject; comments; DOCX, PDF and Markdown export; DOCX import.
Exit (M5): edit, AI rewrite with diff, reload, export DOCX that opens in Word.

### Phase 6. Sheets (about 4 to 6 agent-days)
Two-day spike: Univer OSS vs Glide Data Grid + IronCalc, on 100k cells, formulas, licence limits. Then grid, formulas, formats, charts (ECharts), XLSX import/export, AI formula writing and analysis (structured tools first, sandboxed code later).
Exit (M6): import an XLSX, add formulas and a chart, ask AI "which region grew fastest", export XLSX.

### Phase 7. Image and video (about 8 to 12 agent-days)
Image: WebGL2 compositor behind `Renderer`, layers, crop, about 12 adjustments, local background removal (verify model weights licence), AI generate and inpaint. Video MVP per research 05 section 5: mediabunny import, 2 to 6 tracks, cut/trim/split/ripple, keyframes, transitions, overlays, audio mix, Whisper captions with word highlighting, MP4 export via WebCodecs, OPFS cache and proxies.
Exit (M7): cut a 60 s reel with captions and export 1080p MP4 in Chrome; the 2-hour soak test in `research/15-agent-and-media-architecture.md` section 3 holds heap and open frames flat.

### Phase 8. Sites (about 4 to 6 agent-days)
Puck with blocks built from our design system; AI "page from brief"; responsive preview; publish static to R2 under a subdomain; custom domains later. v2 code-backed builder is future scope.
Exit (M8): prompt to published landing page in under two minutes.

### Phase 9. Desktop and bring-your-own agents (about 4 to 6 agent-days)
Tauri v2 shell loading the SPA build; WebGPU/WebCodecs capability matrix on the three system webviews (Electron fallback decision recorded); native open/save; offline; auto-update; ACP client (spawn user-installed agents with our MCP tools); Ollama provider. Signing certificates are an owner action.

### Phase 10. Launch hardening (about 3 to 5 agent-days)
Billing and credits, abuse protection (BotID-style checks on sign-up and AI endpoints), backups and restore drill, monitoring and alerts, load test of DocRoom and Agent DOs, SEO, legal pages, data export and delete, status page.

Dependency summary: P1 needs P0. P2 needs the P0 schema contract (start against a fake host) and P1 `applyOps`, `outline`, `lint` and `snapshot` before its exit. P3 needs P0 tokens only. P4 needs P1 and P2. P5 and P6 need P0 and the sync package. P7 needs the P1 renderer interface. P8 needs P0 UI and P2. P9 needs a stable P1/P2. For the first few days: P0, then P1 and P3 in parallel, then P2.

---

## 12. Parallel workstreams

Contract first: on day one the main session writes `packages/schema` (types, zod, Op union, test vectors), the `packages/ui` tokens and the API route types. After that, workstreams run in parallel in separate worktrees.

| WS | Owns | Starts | Delivers | Talks to others through |
|---|---|---|---|---|
| WS1 Platform | `apps/web/src/app/api`, `packages/db`, `packages/auth`, `packages/config`, CI, root files | day 1 | auth, workspace API, uploads, tickets, search, CI | Hono RPC types |
| WS2 UI system and shell | `packages/ui`, `apps/web` app shell, dashboard, settings | day 1 after tokens | primitives, chrome, dashboard, `/app/_design` | tokens, component props |
| WS3 Engine | `packages/schema` (owner after day 1), `packages/engine` | day 1 | spikes, commands, ops, renderer, interaction, export | schema and engine public API |
| WS4 Sync | `packages/sync`, `apps/sync` | after WS3 commands | IDB persistence, DocRoom DO, save state, snapshots | `DocSync` interface |
| WS5 Agent | `apps/agent`, `packages/ai-client` | after schema contract | agent runtime, tools, skills, chat UI, evals, MCP | Op schema, client tool interface |
| WS6 Marketing | `apps/web/src/routes/(marketing)`, `apps/web/src/marketing` | after tokens | landing and marketing pages | tokens only |
| WS7 Content | `packages/templates`, `evals/briefs`, asset ingest scripts | after schema contract | templates as code, fonts and icons manifests, eval briefs | schema, layout primitives |
| WS8 Editor UI | `packages/editor` | after WS3 renderer and WS2 primitives | rail, panels, layers, inspector, page strip, dialogs | engine selectors and commands |

Rules:
- One worktree and branch per workstream (`ws/<name>`), rebased on `rebuild` daily; merged with fast-forward after `pnpm check` passes.
- Root files (`package.json`, `pnpm-lock.yaml`, `turbo.json`, `biome.json`, `tsconfig.base.json`) belong to WS1; others add dependencies only in their own package and re-run `pnpm install` after rebase.
- Changes to `packages/schema` after day one go through WS3, with test vectors updated in the same commit.
- Sonnet subagents for non-coding heavy work: verifying versions and licences, reading library docs and summarising APIs for the installed version, writing eval briefs and fixtures, Playwright QA walks with screenshots, visual comparison of our landing against rxresu.me and Onlook, accessibility and Lighthouse audits, code review of each workstream's diff. Their findings are claims until re-checked.

---

## 13. Testing and verification

- Unit (Vitest) in every package; engine golden vectors (input doc plus ops gives expected doc), layout snapshots, migration tests.
- Engine render tests in Vitest browser mode (Playwright provider): pixel snapshots of reference scenes in Chromium.
- Workers and Durable Objects with `@cloudflare/vitest-pool-workers`; database with PGlite.
- E2E (Playwright): auth flows; dashboard; editor create, edit, undo and redo; persistence (close mid-edit, offline edits, two tabs); export downloads parsed and checked (PNG size, PDF page count and text, PPTX zip structure); agent flows against the mock model with recorded fixtures; landing (no console errors, axe clean, reduced motion, mobile).
- Visual regression: `/app/_design` across all themes and modes; landing sections; editor chrome.
- Performance: `pnpm bench:engine`; size-limit per route; Lighthouse CI for marketing; a Playwright trace measuring editor boot and doc open.
- AI: `pnpm eval` replay in CI; prefix-ceiling test; contract test of skill tool names.
- Definition of done for any task: requirement checks pass, `pnpm check` green, relevant e2e green, no new console errors, budgets intact, PROGRESS updated, committed and pushed.

---

## 14. AI spend during development

- Default to mocks: the AI SDK mock language model from the installed `ai` package's test utilities, plus recorded fixtures in `fixtures/ai/` captured once with `pnpm ai:record <scenario>`.
- Live calls need `AI_LIVE=1`, use only the `router` and `worker` roles, print cost at the end, and stop at a hard cap (default 0.50 USD per command, 2 USD per day, tracked in `.ai-spend.json`, gitignored).
- Never generate images in tests; use placeholders. Embeddings for seed templates are computed once (batch API) and stored as fixtures.
- AI Gateway caching on in dev. Log tokens per step, including cached input.

---

## 15. Performance budgets

| Metric | Target |
|---|---|
| Marketing LCP (p75 mobile) | under 1.5 s; CLS 0; INP under 100 ms; first-load JS under 120 KB gzip |
| App shell boot, warm cache | interactive under 1.0 s; cold under 2.5 s on desktop broadband |
| Dashboard | list paints from cache under 100 ms; route transitions under 100 ms with prefetch |
| Document open from IndexedDB | first paint under 300 ms for a 2,000-node document |
| Editor frame | pan and zoom at 60 fps or better with 5,000 nodes; drag in a 2,000-node document under 4 ms script per frame; pointer to paint p95 under 16 ms |
| Commit | single-node edit transaction including IDB enqueue p95 under 4 ms |
| Sync | server ack under 1 s p95 online |
| Agent | plan or first token p50 under 1.5 s; first op on canvas p50 under 3 s for edits; router under 400 ms |
| API | p95 under 150 ms cached, under 300 ms with a DB hit |
| Bundles (gzip) | app shell under 250 KB; engine chunk under 500 KB; heavy features (background removal, video, sheets) lazy and loaded on first use |

---

## 16. Security

Checklist from `research/11-platform-stack.md` section 6, plus fixes for every issue found in the old app (`research/01-current-audit.md` section 7):
- Cookies HttpOnly, Secure, SameSite=Lax, `__Host-` prefix where possible. CSRF via SameSite plus Origin and `Sec-Fetch-Site` checks on mutations (Hono `csrf()`); exact-origin CORS; socket upgrades check Origin.
- CSP with nonces: `default-src 'self'`, `script-src 'self' 'wasm-unsafe-eval'`, explicit `connect-src` for api and wss, `frame-ancestors 'none'` except the embed route; HSTS; `nosniff`; strict referrer policy; Permissions-Policy.
- Authorization middleware: every handler resolves workspace membership and role; share tokens stored hashed; DocRoom checks role per message; agent tools only touch documents the caller can edit.
- No secret in client bundles: only `VITE_PUBLIC_*` variables reach the browser, enforced by a build check. No default fallback secrets anywhere; missing secrets fail startup.
- Uploads: the server signs a Cloudinary upload whose public id is fixed to `arture/u/{workspace}/{sha256}` with overwrite off, so one workspace cannot claim another's file by hash; `complete` only accepts a url on our cloud with that exact id; type and size are checked before signing (PNG, JPEG, WebP, GIF, AVIF, 20 MB) and Cloudinary rejects bytes that are not an image. SVG is not accepted until it can be sanitised or rasterised. A signature does not bind file size; an upload preset with a size limit closes that once the owner sets one up. User content is served from Cloudinary's domain, not ours.
- Image proxy: https only, public IPs only, redirect cap with re-validation, size and time caps, type allowlist.
- Rate limits: auth endpoints, AI turns per user, uploads, exports, share link creation.
- AI: zod-validate every op; cap ops per turn; id allowlist; treat text from images, web pages and MCP results as untrusted data; moderation on image prompts; spend circuit breaker; PII scrubbing before traces.
- BYOK keys envelope-encrypted (AES-GCM, per-workspace data key wrapped by a secret), never returned to the client after save (only last 4).
- Supply chain: frozen lockfile, Renovate, `pnpm audit` in CI, gitleaks in CI.
- Owner actions: rotate the Cloudinary secret that was exposed through a `NEXT_PUBLIC_` variable in the old app, and any Pexels, Pixabay or Unsplash keys that were `NEXT_PUBLIC_`.

---

## 17. Environment and secrets

The repo is private and the owner committed the root `.env` as the single source of secrets (old app keys plus the v2 additions at its end). A script `pnpm env:sync` copies the needed keys into each app's gitignored `.dev.vars` (Workers) and `.env.local` (web). `.dev.vars.example` files list names only. Everything runs locally without the optional ones (mocks and local emulators). Keys available today: Gemini (4, free tier), OpenRouter (3), Groq (free tier), Vercel AI Gateway, Cloudflare account and AI token, Google OAuth, Unsplash/Pexels/Pixabay, Pinecone and Pusher (unused in v2), Cloudinary (migrate assets then drop). Azure is optional and empty. Live runs use the Gemini and Groq free tiers first, with the AI Gateway key as the paid fallback (team budget capped at 5 USD per month). Production hosting is zero cost (see section 4 Hosting).

| Variable | App | Phase | Required | Local default |
|---|---|---|---|---|
| `BETTER_AUTH_SECRET` | web | 0 | yes | random string |
| `DATABASE_URL` | web | 0 | yes | PGlite file or local Postgres; Neon free tier Postgres (Vercel Marketplace) in production |
| `WS_TICKET_SECRET` | web, sync, agent | 1 | yes | random string |
| `APP_ORIGIN`, `SYNC_ORIGIN`, `AGENT_ORIGIN` | all | 0 | yes | localhost ports (the API shares `APP_ORIGIN`) |
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `GITHUB_CLIENT_ID`, `GITHUB_CLIENT_SECRET` | web | 0 | optional | providers hidden when unset |
| `RESEND_API_KEY` | web | 10 | optional | magic links logged to console |
| `UNSPLASH_ACCESS_KEY`, `PEXELS_API_KEY` | web | 1 | optional | stock tab hidden when unset |
| `AI_GATEWAY_API_KEY` | agent, web | 2 | for paid fallback | mock model; team budget capped at 5 USD per month |
| `GEMINI_API_KEY`, `GEMINI_API_KEY_2` .. (free tier) | agent | 2 | for live runs only | mock model |
| `GROQ_API_KEY` | agent | 2 | optional | fast role falls back to worker role |
| `VERCEL_TOKEN` | dev only | 0 | for CLI deploys | Vercel MCP or no deploys |
| `AZURE_OPENAI_API_KEY`, `AZURE_OPENAI_RESOURCE` | agent | 2 | optional | mock model |
| `AI_ROLE_ROUTER`, `AI_ROLE_WORKER`, `AI_ROLE_CRITIC`, `AI_ROLE_PRO`, `AI_ROLE_IMAGE`, `AI_ROLE_EMBED` | agent | 2 | for live runs only | mock |
| `CF_ACCOUNT_ID`, `CF_AI_GATEWAY_ID` | agent | 2 | optional | direct provider calls |
| `GOOGLE_GENERATIVE_AI_API_KEY` | agent | 2 | optional | alias for the Gemini key when the SDK expects it |
| `OPENROUTER_CLIENT_ID` | web | 2 | optional | OpenRouter OAuth hidden |
| `BYOK_ENCRYPTION_KEY` | web, agent | 2 | yes when BYOK on | random 32 bytes |
| `SENTRY_DSN`, `POSTHOG_KEY` | web, agent | 10 | optional | off |

Durable Objects are bindings (Miniflare locally), not secrets. `DATABASE_URL` for production comes from the Neon integration on Vercel.

---

## 18. Salvage, deletion and port map

### 18.1 From the old app (details: `research/01-current-audit.md` section 11)
Port before deleting:
- Asset taxonomy and ingest idea (types, categories, tags, themes) into `packages/templates` and the `assets` model.
- `src/lib/design/*` design helpers worth keeping (palette and typography logic) into engine or templates after review.
- Filter catalogue (names and parameter ranges) from the WASM module as metadata for the future image editor; not the WASM code itself.
- Stock image route logic (Pexels, Pixabay, Unsplash) re-written server-side in the `apps/web` API.
- Size presets.
- Indian-market content from the old demos (festivals, local business types, copy tone) as eval briefs and template themes.
- Any rows in the old Mongo `Template` and `Asset` collections, exported once by a script if the owner provides a connection (optional).
Delete: the whole Next app (`src/`, `prisma/`, `wasm/`, `__tests__/`, root `test-*.ts`, `fix.js`, `tempjson.json`, jest and next configs, `tailwind.config.ts`, `components.json`, Dockerfile and compose, `package-lock.json`, `.eslintrc.json`, `.prettierrc`, `.dockerignore`). History keeps them; read with `git show main:<path>`. Also remove `@imgly/background-removal` (AGPL) and Pusher entirely.

### 18.2 From reference repositories

| Source | What to take | Target | Licence action |
|---|---|---|---|
| onlook `main` `packages/events/src/events.ts` | typed event log with seq and replay; UI as a projection | `packages/ai-client` | Apache-2.0, NOTICE if code is copied |
| onlook `main` `apps/studio/src/main/agent-host/*tools*.ts`, `tool-names.ts` | tool taxonomy: capture, read, working and waiting badges, per-tool approval mode, op cap per request | `apps/agent/src/tools` | Apache-2.0 |
| onlook `main` `main/canvas/document.ts`, `log.ts` | pure reducer with author-tagged ops and inverses (pattern; we use Yjs) | engine design reference | none (pattern) |
| onlook `main` `apps/studio/src/theme/REGISTER.md` | practice of documenting every unspecified UI value | `packages/ui/REGISTER.md` | none (practice) |
| onlook `v1` `packages/ai/src/agents/root.ts`, `apps/web/client/src/app/project/[id]/_hooks/use-chat` | streamText loop, client tools, tool repair, smooth stream | `apps/agent`, `packages/ai-client` | Apache-2.0 |
| onlook `v1` git checkpoints per message | checkpoint per user message with restore | agent (snapshot rev per message) | pattern |
| onlook `v1` `store/editor/history` | transaction batching rules | engine history tests | pattern |
| OpenDesign `lib/fit-text.ts`, `fields.ts`, `rich-text.ts` | shrink-to-fit with max lines, template fields with `{{vars}}` | `packages/engine` text, `packages/templates` | MIT, NOTICE |
| OpenDesign agent mode (`?agent=true`) | large targets, no hover-only UI for computer-use agents | `packages/editor` | MIT |
| presenton (11 items in research 04 section 10.6) | outline, layout selection, content-fill prompts; exact-length schema trick; slide-first then assets streaming; overflow rules and font ladder; chat tool taxonomy; theme role selection; image service abstraction; infographic catalogue | `apps/agent` deck skills, slides pipeline | Apache-2.0, NOTICE |
| openreel action log with inverses; decode worker pool; OPFS cache by content hash; mediabunny export; smart render | video module | MIT, NOTICE |
| reactive-resume `apps/web/src/features/homepage/scroll.ts`, `landing.css` utilities, `ui.tsx` (TypedText, SceneCaption), `components/ui/rolling-number.tsx` | scroll progress engine, CSS typed text, odometer | `apps/web/src/marketing` | MIT, NOTICE |

Do not take: Onlook Central Icons, name, logo or Astryx (licence unverified); OpenDesign `@clawnify/*` runtime; Presenton's export binary and template art; anything from the owner's employer repos beyond the patterns in research 02.

---

## 19. Risks and owner decisions (defaults chosen; owner may override)

| Risk | Mitigation |
|---|---|
| `@cloudflare/think` is 0.x and experimental | pin versions, wrap in `runtime.ts`, keep tools and prompts in plain AI SDK shapes, fallback documented |
| Custom renderer effort and text quality | spike gate in 6.9; Konva fallback; CanvasKit later |
| Prompt prefix cost blowup | 6k-token ceiling test, eager tools capped at 10, skills loaded on demand, lazy integrations |
| Univer Pro gating | sheets spike with plan B |
| Model price and catalogue drift | role map config; re-verify Azure pricing through the retail prices API before budgeting |
| Subscription terms for BYO | MCP and API keys only on web; desktop ACP gated on a terms check |
| WebGPU/WebCodecs gaps in system webviews | capability matrix before desktop ships; WebGL2 and ffmpeg fallbacks |
| Template volume | templates as code plus batch-assisted drafting with human curation |
| Free-tier quotas (Vercel Hobby function limits, Workers Free request and DO limits, Neon free storage and compute hours, Gemini and Groq rate limits) | track usage in PROGRESS; role map falls back across providers; degrade features instead of enabling paid plans; see `research/12-cloudflare-free-tier.md` |
| Gemini API free tier terms allow Google to use prompts and outputs to improve products | never send real user documents or personal data through free-tier keys in production; use them for development, evals on synthetic briefs and demos, and route user traffic through the paid gateway fallback once real users exist |
| Cloudflare coupling | interfaces at `DocSync`, `runtime.ts`, `model.ts`; Postgres stays portable |

Owner decisions, with the default the agent proceeds on:
1. Landing look: RR structure, Graphite monochrome skin, Instrument Serif display words, Paper theme for the warm RR feel. Default as written in 9.1.
2. Signal accent: the editor's selection blue.
3. Domain: placeholder `arture.app` until the owner sets one.
4. Old data: migrate users, templates and assets only; old canvases are not converted unless the owner confirms there are real users with work worth keeping.
5. Billing provider: decided in Phase 10 (Polar default).
6. Desktop: Tauri v2.
7. Wordmark: "arture" set in Geist 600 with tight tracking until the owner supplies a logo.

---

## 20. Future scope

Comments and review mode; full multiplayer UI in every module; plugin SDK and public API; template marketplace; brand kit from a website URL; AI video generation and voiceover; motion design for social posts (animated designs exported as MP4/GIF/Lottie); Figma, PSD and Canva import; code-backed site builder (v2) with GitHub export; on-device models in desktop (WebGPU LLMs); team analytics, SSO and SCIM; self-hosting; mobile viewer and light editor; print ordering; social scheduling.

---

## 21. Research index

| File | Contents |
|---|---|
| `research/01-current-audit.md` | old app root causes with file:line citations, security issues, salvage list |
| `research/02-agent-patterns-from-local-repos.md` | Think/Agents SDK turn structure, skills, lazy tools, typed cards, grounding, evals, owner's engineering discipline |
| `research/03-onlook-opendesign.md` | Onlook 2.0 and v1 and OpenDesign teardown: editor, AI tools, event log, checkpoints, design tokens, licences |
| `research/04-presentations.md` | Presenton teardown, AI slides state of the art, deck schema, pipeline, export libraries |
| `research/05-video-image.md` | OpenReel teardown, video and image libraries and licences, renderer and export architecture, phasing |
| `research/06-landing-page.md` | Reactive Resume landing internals, premium SaaS patterns, section-by-section spec |
| `research/07-design-system.md` | copy-ready tokens, six themes, typography, component sizes, motion, accessibility |
| `research/08-canvas-engine-sync.md` | engine comparison, document schema, undo, Yjs and Durable Object sync, performance, export, pitfalls |
| `research/09-ai-agents.md` | agent stack, model routing and costs, caching, BYO matrix, tool schemas, generative UI, MCP |
| `research/10-docs-sheets-sites.md` | docs, sheets and site builder choices, workspace model, cross-module AI |
| `research/11-platform-stack.md` | framework, hosting, database, auth, realtime, desktop, tooling, Drizzle schema, security, budgets |
| `research/13-assets-search-storage.md` | asset sources and licences, static library build, client search and filters, photo providers, Cloudinary storage |
| `research/14-design-language.md` | palettes, type pairings, scale, house rules, lint checks, looks, catalogue tests, Indian font roles |
| `research/15-agent-and-media-architecture.md` | one agent loop with skills and tools per module, image crop and focus, memory rules and soak tests for long video, order of work |
| `research/16-agent-ui-kit.md` | agent component library: references (AI Elements, prompt-kit, assistant-ui), density and motion rules, mascot states, component list |
