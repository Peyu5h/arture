# Progress

Current phase: 0 (mostly built; web, API, db and Workers in progress 2026-12-05). Branch: `rebuild`.
Tick items as they land, in the same commit as the work. Add one dated line to the log per working session.

## Owner actions (not for the agent)

Everything the agent cannot do without you. The agent keeps this list current; each item says what it unblocks. Work that needs none of these keeps going.

Keys and accounts
- [ ] Vercel env for previews: add `PEXELS_API_KEY`, `PIXABAY_API_KEY`, `NEXT_PUBLIC_UNSPLASH_CLIENT_ID` (or `UNSPLASH_ACCESS_KEY`) and `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`, either in the Vercel dashboard or by putting `VERCEL_TOKEN` in `.env` and running `pnpm env:vercel`. Unblocks: photo search, copying photos and uploads to Cloudinary on previews. Until then the Photos panel names the missing keys and uploads stay on the device.
- [ ] Neon database for previews and production (`DATABASE_URL`, Vercel Marketplace, free tier). Unblocks: documents, uploads and accounts that survive between serverless instances. Today the server falls back to an in-memory PGlite per instance, so server-side lists are not durable on Vercel.
- [ ] Rotate the Cloudinary secret and any Pexels, Pixabay or Unsplash keys that were exposed through `NEXT_PUBLIC_` variables in the old app.
- [ ] Live AI runs (Phase 2): Gemini and Groq keys are already in `.env`; `AI_GATEWAY_API_KEY` is the paid fallback (budget 5 USD per month). Azure is optional.

Approvals
- [ ] Deploy the agent and sync Workers to your Cloudflare account (Workers Free). Unblocks: Ask Arture and cloud sync on previews. Until then both are built and tested locally against mock models. After the agent deploy: set `AGENT_HOST` (the Worker host, no scheme) in the Vercel env, and set the agent's `WEB_ORIGINS` var to the preview and production origins (comma separated); the agent refuses any other browser origin.
- [ ] Production deploys, domain and DNS.

Decisions
- [ ] Confirm or override the defaults in PLAN.md section 19 (landing look, accent, domain, old data).

Network for this agent environment (optional)
- [ ] Allow api.cloudinary.com, res.cloudinary.com, api.unsplash.com, api.pexels.com, pixabay.com for the cloud agent so it can verify photo search and uploads end to end. Without it those paths are tested with mocks only.

Later
- [ ] Code-signing certificates for desktop.

## Phase 0. Foundation

Done
- [x] Create `rebuild` from `main`; git identity and `core.hooksPath .githooks`; commit-msg hook
- [x] Agent definitions in `.claude/agents` and skills in `.claude/skills`
- [x] Salvage per PLAN 18.1 into `docs/legacy-salvage.md`
- [x] Remove the old app files; new `.gitignore`
- [x] `packages/schema`: Doc and Node types, zod schemas, Op union, `tmp_` id rules, fractional index helpers
- [x] `packages/engine` core: doc store over Yjs, single write path, `applyOps` with tmp ids and readable errors, history (one AI run is one undo step), outline, lint, Canvas2D renderer, hit test; 9 tests including a perf budget
- [x] `packages/ui`: `tokens.css`, `themes.css` (themes, light and dark), fonts

In progress 2026-12-05
- [x] pnpm workspace, Turborepo, Biome, `tsconfig.base.json` (strict), Vitest workspace, Playwright config; root scripts (`dev`, `check`, `test:e2e`, `bench:engine`, `env:sync`, `db:generate`, `shots`; `eval`, `ai:live`, `ai:record` moved to Phase 2)
- [x] `pnpm env:sync` copying keys from the committed root `.env` into per-app gitignored files
- [x] Package dependency-rule lint script (PLAN 5.2)
- [x] `apps/web`: Next.js 16 App Router; landing (server components, prerendered), dashboard, basic editor as a client component via `next/dynamic` `ssr:false`; `/app/_design` gallery
- [x] API in `apps/web/src/app/api/[[...route]]/route.ts`: Hono (Node runtime), Better Auth (guest, magic link to console, Google and GitHub when configured, passkeys, organizations), typed RPC client
- [x] `packages/db`: Drizzle schema and migrations, PGlite locally, Neon free tier in production
- [x] `apps/sync`: Cloudflare Worker, DocRoom DO (y-partyserver), SQLite storage only
- [x] `apps/agent`: Agents SDK Worker skeleton, pinned versions, `runtime.ts` wrapper, `model.ts` with mock provider and role strings, hello turn over WebSocket
- [x] `ui` primitives re-skinned (button, input, select, tabs, menu, tooltip, dialog, toast, command, resizable)
- [x] `.dev.vars.example` per app; README quick start; `NOTICE.md`
- [x] GitHub Actions: `.github/workflows/ci.yml` lint, typecheck, test, web build, e2e; later size-limit (gitleaks needs an allowlist for the committed root `.env`)
- [x] Vercel project connected (root `apps/web`) and first preview deploy
- [x] Exit check: fresh clone, `pnpm i && pnpm dev`, guest sign-in, theme switch, CI green

## Now. Professional bar (owner review 2026-12-09, PLAN 2.1)

Runs next, alongside the Phase 1 spikes. Each item is ticked only after the PLAN 2.1 review gate.
- [ ] Dashboard home rebuilt to PLAN 10.2: top bar with search, import, new and account menu; prompt box; continue-editing card; capability tiles with drawn previews; recent grid/list with sort, filter and context menu; full sidebar; theme moved to the account menu (built; left: the prompt box starting an agent run needs Phase 2, recent multi-select, trash and folders need the workspace api)
- [x] Settings > Appearance (theme and mode) and the account menu
- [x] Import by drop (images first; other kinds show an honest "soon")
- [ ] Editor chrome pass: file menu, layers panel, context toolbar, page strip, share and export entry points, against Figma and Canva
- [ ] Landing rebuilt to PLAN 9.2 with real product visuals and motion: MiniCanvas hero, module loops, scroll scenes, product shots from `pnpm shots`
- [ ] Glitch sweep: layout shift, theme or font flash, overlaps, clipped text, missing states, at 1280, 1440, 1920 and mobile (first pass 2026-12-11 done and fixed; left: landing hero copy over the ruler art at 1440, hero card clipped at 390, phone editor has no draw tools or zoom, page strip hover buttons cover the page number, axe not installed)
- [ ] Visual-reviewer subagent pass on dashboard, editor and landing against references; findings fixed (first pass 2026-12-11: P1s fixed; P2/P3 left: landing hero density and scene gaps, Elements chips and coloured previews, Ask empty state layout, control heights 24/28/32, settings selected-theme style, low-contrast `Soon` and prompt tabs in dark)

## Phase 1. Engine and design editor

Spike gate (PLAN 6.9), results recorded below
- [ ] Spike 1 rich text layout (mixed runs, Devanagari, Arabic) vs DOM reference
- [ ] Spike 2 render: 5k nodes pan/zoom, drag in 2k-node doc
- [ ] Spike 3 Yjs + IndexedDB write and load cost
- [x] Spike 4 AI run undo grouping
- [ ] Spike 5 vector PDF with embedded fonts
- [ ] Decision recorded: Canvas2D custom renderer or Konva fallback

Engine
- [ ] Doc store read model over Y.Doc (per-node immutable objects, children index, version counter, per-id subscriptions)
- [ ] `commands` with `transact` choke point and invariants
- [ ] `applyOps`, `settle`, `lint`, `outline` (pure, DOM-free, run in Vitest node and Workers pool)
- [ ] Layout pass: auto-layout frames, constraints, text auto-size
- [ ] Renderer: display list, Canvas2D backend, content and overlay canvases, dirty rAF loop, culling, node bitmap caches, DPR handling
- [ ] rbush hit testing, marquee, precise shape tests
- [ ] Image pipeline: createImageBitmap in a worker, mip LRU
- [ ] Font manager: FontFace loading, relayout on load
- [ ] Interaction tools: select, frame, rect, ellipse, line, text, image, hand, zoom; preview overlay; handles; rotation; modifiers
- [x] Snapping and guides; nudge; align and distribute; group and ungroup; duplicate; z-order
- [x] Text editing overlay with Tiptap; IME; undo routing
- [ ] Clipboard (internal format, OS images, SVG, text)
- [ ] History: Y.UndoManager, grouping rules, selection restore, AI capture window and node locks

Sync and persistence
- [ ] `packages/sync`: y-indexeddb persistence, save-state machine, flush on hide, retry
- [ ] DocRoom DO with y-partyserver: SQLite log, compaction alarm, R2 snapshot, role check, ticket auth
- [ ] Cold open from R2 snapshot via CDN, then tail
- [ ] Version history: auto snapshots, named versions, restore
- [ ] Thumbnails rendered in a worker and uploaded
- [ ] Data-loss e2e: close mid-edit, offline edits, two tabs

Editor UI
- [ ] Editor chrome: top bar, rail and panels, inspector, page strip, zoom pill, context toolbar
- [ ] Layers panel (tree, reorder, rename, lock, hide, search)
- [ ] Inspector sections (layout, fill, stroke, radius, effects, text, image, auto-layout)
- [ ] Command palette registry shared with menus, tooltips and shortcuts dialog
- [ ] Context menu; keyboard shortcuts per PLAN 3.4
- [x] Pages: add, reorder, duplicate, delete

Assets, templates, export
- [x] Uploads via presigned R2 PUT, content-hash dedupe (done as local-first plus signed Cloudinary upload, see Decision changes 2026-12-11)
- [ ] Stock photos (server-side Unsplash and Pexels), icons, shapes, curated fonts
  - [x] Asset build: icon, sticker and shape chunks plus search index (`packages/assets`)
  - [x] Insert panel: tabs, instant search, filters, related tags, click and drag to insert
  - [x] Canvas draws images and scaled vector paths; shadow and blur effects
  - [x] Font catalogue and picker with categories, on-demand loading, text style presets
  - [ ] Photo search route (Unsplash, Pexels, Pixabay) and Cloudinary copy on place
  - [ ] Uploads to Cloudinary with an assets row
- [ ] Brand kit model and panel
- [x] Export PNG, JPG, WebP, SVG, PDF (multi-page; PDF text is outlines plus a hidden text layer, see Decision changes 2026-12-11)
- [x] Templates as code: 20 for M1 across 6 formats (posts, portrait, story, slides, A4, banner), engine-drawn thumbnails; photo templates pending
- [x] New-document flow from presets and templates
- [ ] Perf budgets verified with `pnpm bench:engine` and boot trace
- [ ] M1 exit review (PLAN 11, Phase 1)

## Phase 2. Agent v1

- [ ] Runtime wrapper on Think with pinned versions; ticket auth on connect; thread per document (thread per document and origin allowlist done on `AIChatAgent`; ticket auth left)
- [ ] `model.ts` role map, AI Gateway, BYOK resolution
- [ ] L0 code intents; L1 router with structured output
- [ ] Client tools: `read_doc`, `apply_ops` (streaming partial input applied per complete op), `snapshot`, `ask_user` (`read_doc` and whole-batch `apply_ops` done; streaming per op, `snapshot`, `ask_user` left)
- [ ] Server tools: `search_assets`, `brand_kit`, `generate_image`, `remove_background`, lazy `search_tools` and `execute_tool`
- [ ] Approval policy via `toolApproval`
- [ ] Skills: `design-generate`, `design-edit`, `brand-kit`, `layout-and-spacing`, `typography`, `color`, `resize-reflow`, `critique`; contract test
- [ ] Prompt layout for caching; 6k-token prefix ceiling test
- [ ] Root scripts `eval`, `ai:live` (spend cap printed), `ai:record` (fixtures into `fixtures/ai/`)
- [ ] Chat dock UI: all part renderers, plan card, approval card, variants grid, ask-user card, suggestions, stop, resume, error reference (basic dock done: text and tool steps with undo, suggestions, stop, not-connected and unreachable states; cards, resume and error reference left)
- [ ] Canvas affordances: AI cursor chip, working outlines, hover highlight of touched nodes
- [ ] Checkpoint per user message and restore
- [ ] Variants: four parallel workers with style directions and template seeds
- [ ] Critique loop (opt-in, two rounds max)
- [ ] Template and asset embeddings (batch), pgvector search
- [ ] Preference memory with settings UI
- [ ] Usage metering, quotas, usage meter UI
- [ ] Tracing with turn id; scrubbing
- [ ] Evals: 30 briefs, scorers, replay in CI, live runner with spend cap; first baseline recorded
- [ ] MCP server (`list_documents`, `read_doc`, `apply_ops`, `render_snapshot`, `search_templates`, `export`) with OAuth
- [ ] BYOK settings and OpenRouter OAuth
- [ ] Dashboard prompt box creates a document and starts a run
- [ ] M2 exit review

## Phase 3. Landing, marketing site, dashboard polish (parallel from Phase 0)

- [ ] Marketing layout, header with scene nav and theme switch, footer with wordmark reveal
- [ ] Scroll engine (`<Scene>`, `useSceneProgress`), reduced-motion handling
- [ ] Hero with prompt box and MiniCanvas scripted state machine
- [ ] Proof strip (real numbers or changelog strip)
- [ ] Module showcase with six live mini-UIs
- [ ] AI section, bento, templates marquee, pricing teaser, FAQ with JSON-LD, closing CTA
- [ ] Pages: pricing, templates gallery and template pages, changelog, privacy, terms
- [ ] SEO: meta, OG image generation, sitemap, robots
- [ ] `pnpm shots` capturing real product screens
- [ ] Lighthouse CI, size budgets, axe, mobile and reduced-motion screenshots
- [ ] Visual review against rxresu.me and onlook.com by a sonnet subagent; fixes applied
- [ ] Dashboard polish: empty states, skeletons, prefetch, virtualized grids
- [ ] M3 exit review

## Phase 4. Slides
- [ ] Deck kind, present mode, presenter notes
- [ ] Archetypes (about 40) with variant layouts, theme generation
- [ ] Generation pipeline with streaming events and outline gate
- [ ] Per-slide regenerate, change layout, rewrite, shuffle
- [ ] PPTX and PDF export; M4 exit review

## Phase 5. Docs
- [ ] Tiptap with Yjs, blocks, slash menu, embeds
- [ ] AI writing with inline diff; comments
- [ ] DOCX, PDF, Markdown export; DOCX import; M5 exit review

## Phase 6. Sheets
- [ ] Spike Univer vs Glide + IronCalc; decision recorded
- [ ] Grid, formulas, charts, XLSX IO, AI analysis; M6 exit review

## Phase 7. Image and video
- [ ] WebGL2 compositor, image adjustments, background removal, AI generate and inpaint
- [ ] Video MVP per PLAN Phase 7; M7 exit review

## Phase 8. Sites
- [ ] Puck blocks from our design system, AI page from brief, publish; M8 exit review

## Phase 9. Desktop and BYO agents
- [ ] Tauri shell, capability matrix, offline, open/save, auto-update
- [ ] ACP client (terms check first), Ollama provider

## Phase 10. Launch hardening
- [ ] Billing and credits, abuse protection, backups drill, monitoring, load tests, legal, data export and delete

## Spike results

- Spike 4 (2026-12-09): pass. 40 ops streamed with an async gap between each, plus a peer edit applied as a Yjs update with the remote origin at op 20, undo in exactly one step; the remote edit survives and selection is restored (`packages/engine/tests/history.test.ts`). Kept as a regression test rather than a throwaway spike.

## Decision changes

- 2026-12-11 Design language as code. Palettes with roles, type pairings, a type scale and house rules live in `packages/templates/src/design`. Engine lint grows to twelve checks with errors and warnings, and is measured with real text layout in the browser. Templates carry a look, and tests hold the catalogue to variety and to zero lint errors. Reason: the visual review found the same faults across templates, and an agent needs rules it can check, not taste. PLAN TPL-6 and 7.3 updated; research 14 added.

- 2026-12-11 India first: templates, presets, examples and agent defaults lean Indian (rupee, Indian scripts and occasions) at the owner's request. Indian script fonts come from Fontsource on npm as split script and latin files; reading google/fonts on GitHub is outside this session's repository scope.

- 2026-12-09 Professional bar. The owner judged the Phase 0 landing, dashboard and editor to be AI slop. PLAN 2.1 adds reference parity, show-never-tell visuals, density, capabilities up front, resume-first home, settings out of the chrome, no glitches and a review gate. PLAN 10.2 dashboard spec rewritten. A new "Now" section in PROGRESS puts the dashboard, editor chrome and landing rebuild next, alongside the Phase 1 spikes.

- 2026-12-10 Brand palette and landing motion. The owner found the logo blue and the first landing still "AI-ish" and chose paper + vermilion: warm off-white paper, ink text, one vermilion accent (`--brand` #E5482A), logo drawn in ink. The landing now uses Motion (MIT) for in-view reveals and spring-smoothed scroll progress, plus Lenis (MIT) smooth scroll with anchors, both off under reduced motion; `--p` per scene still drives the CSS. GSAP not used: its licence text could not be read from the container, add it only after the owner reads and accepts it. PLAN 9.1, 9.3 and the stack table updated.

(date, decision, reason, PLAN section updated)

- 2026-12-11 PDF text is drawn as glyph outlines with an invisible text layer instead of embedded subset fonts. Reason: our fonts are variable WOFF2 files and pdf-lib's fontkit fork reads neither WOFF2 nor variation instances, so embedded text would lose weights; outlines from fontkit 3 at the run's weight match the canvas (under 0.2 percent of pixels differ, all anti-aliasing) while the hidden layer keeps search, selection and copy. PLAN 6.8 updated.

- 2026-12-11 Uploads are local first. A dropped, pasted or chosen image is stored in IndexedDB by sha256 and placed at once as `local:<sha>`, so it works offline, before sign-in and without Cloudinary keys; a background sync signs, uploads straight from the browser to Cloudinary, records the asset and swaps the reference with a non-undoable migration. Reason: no base64 in documents, no wait on the network, and the app stays usable while keys are missing. PLAN ED-9 and the uploads security line updated.

- 2026-12-10 Asset storage moves from R2 to Cloudinary's free plan for user uploads and placed stock photos (keys already in `.env`, transforms keep bandwidth low, R2 stays reserved for exports if confirmed free). The built-in icon, sticker and shape library is static files built from npm packages and searched client-side, with no search server. PLAN ED-9 updated; research 13 added.

- 2026-12-10 Template thumbnails are rendered by the engine in the browser and cached in memory, not by a build script. Reason: twelve small pages draw in a few milliseconds, the thumbnail can never drift from what opens, and there is no image build step or binary in the repo. PLAN TPL-2 updated.

- 2026-12-09 Theme palette persisted in localStorage and applied by a pre-paint inline script instead of a cookie read in `layout.tsx`. Reason: reading cookies in the root layout makes every marketing route dynamic; the script gives the same no-flash result while keeping them prerendered. PLAN section 8 updated.

- 2026-12-05 Next.js 16 App Router replaces TanStack Start. Reason: owner preference; fast and Vercel-native. Marketing pages are server components, the editor is a client component via `next/dynamic` `ssr:false`, the engine runs outside React. PLAN sections 4, 5.1, 5.2, 11 updated.
- 2026-12-05 Zero-cost hosting. `apps/web` (UI and API, Hono in a Next route handler) on Vercel Hobby; `apps/api` removed; `apps/sync` and `apps/agent` on Cloudflare Workers Free with Durable Object SQLite storage only; Neon free Postgres in production, PGlite locally. No Queues, Containers or paid R2. AI roles use Gemini and Groq free tiers first, AI Gateway (5 USD per month cap) as paid fallback. PLAN sections 4, 5, 17, 19 updated.

## Log

- 2026-12-05 research (11 reports in `docs/research/`), PLAN.md, CLAUDE.md, commit hook and attribution settings written. No code yet.
- 2026-12-05 docs and CI updated for Next.js 16, zero-cost hosting and the new monorepo layout (PLAN, HANDOFF, PROGRESS, CLAUDE checks, README, `.github/workflows/ci.yml`).
- 2026-12-05 session ended early (usage limit). Committed: monorepo root (pnpm 10, turbo, biome, tsconfig), packages/schema (types, ops, tests green), packages/engine (doc store, single write path, applyOps, history with one-step AI undo, outline, lint, Canvas2D renderer, hit test; 9 tests green incl. perf budget), packages/ui (tokens, six themes, Button, Kbd), manifests for packages/db, apps/web, apps/sync, apps/agent (deps installed, little or no source yet), .claude/agents and .claude/skills, docs/legacy-salvage.md, CI workflow. Parallel agents for apps/web, api/auth/db and Workers were stopped while still reading docs: redo those three workstreams first (prompts in this session's plan: web shell with landing, dashboard and engine-backed editor; Hono API + Better Auth + Drizzle with PGlite locally and Neon on Vercel; sync DocRoom and Agents SDK worker on Cloudflare free plan with docs/research/12-cloudflare-free-tier.md). Vercel project arture-v2 (root apps/web) is connected to this repo with auth, ticket, BYOK and Google env vars set; previews will fail until apps/web has source. AI Gateway team budget capped at 5 USD per month; default model roles use Gemini and Groq free tiers.
- 2026-12-09 biome migrated to 2.6 config (`preset`, md excluded, `!important` allowed only in tokens.css), engine renderer lint cleanups; `scripts/check-deps.mjs` (PLAN 5.2 rules) and `scripts/env-sync.mjs` (root `.env` to per-app gitignored files, values never printed).
- 2026-12-09 `apps/web` shell: Next 16.5 with `@tailwindcss/turbopack` (Next 16.5 docs default; PostCSS plugin dropped), Geist via `geist/font`, Instrument Serif on marketing only, tokens imported from `@arture/ui` (tailwind imports moved from tokens.css to the app's globals), mode via next-themes and palette via a pre-paint localStorage script so `/` stays prerendered; interim honest landing (hero and module status list); `SegmentedControl` primitive on Radix ToggleGroup. Verified: build static, theme and mode persist across reload with no console errors.
- 2026-12-09 basic editor at `/app/d/[docId]` (client chunk via `next/dynamic` `ssr:false`): `apps/web/src/editor` (`viewport.ts` canvas controller with dirty rAF, pan, zoom, select, move, corner resize, create frame/rect/ellipse/text, shortcuts; `doc.ts` Yjs + y-indexeddb per doc and Geist registered as a FontFace for canvas text; inspector with geometry, fill and text). Every write goes through `applyOps` with a label. `NumberField` and `Tooltip` primitives in `packages/ui`. Playwright config (`PW_CHROMIUM_PATH` for preinstalled browsers) and e2e `editor.spec.ts` (draw, edit, undo/redo, reload persistence) green.
- 2026-12-09 dashboard `/app` (size presets, recent grid with engine-rendered thumbnails, delete, skeleton and empty states) over an on-device index (`src/lib/local-docs.ts`, zod-validated localStorage) until the workspace API lands; inline title in the editor; `/app/_design` gallery (folder `%5Fdesign`, hidden when `VERCEL_ENV=production`) with roles, type, buttons, controls, status across all six themes. e2e `dashboard.spec.ts` green. Follow-up: replace `confirm()` on delete with the Dialog primitive.
- 2026-12-09 Vercel: git pushes to `rebuild` deploy previews (READY, e.g. arture-v2-git-rebuild-peyu5hs-projects.vercel.app; `/app/_design` 200 prerendered via MCP fetch). Ignored build step skips `ccr-*`/`claude/*` branches and commits that do not touch `apps/web`, `packages` or the lockfile. Playwright can run against a protected preview with `E2E_BASE_URL` + `E2E_VERCEL_SHARE` (global setup trades the share token for the cookie); blocked in the cloud sandbox until the preview host is allowed.
- 2026-12-09 platform: `packages/db` (Better Auth tables generated with `auth@1.7.29 generate` into `auth-schema.ts`, app tables `folders` and `documents`, drizzle-kit migration `0000_init`, `createDb` picks Neon http for a postgres URL else PGlite in a dir or memory and migrates). Hono API at `/api` in a Next route handler (Node runtime): `csrf()`, Better Auth at `/api/auth/*` (anonymous, magic link logged to the server console, organization, passkey; Google and GitHub only when keys exist), `/api/documents` list and create scoped to a personal workspace created on first use; zod at the boundary, `{ ok }` results; typed `hc<Api>` client. PGlite kept out of the bundle (`serverExternalPackages`) and migrations traced into the function. Vitest API tests (guest flow, 401, 400, cross-site 403) green; verified with curl against `next start`. Follow-ups: sign-in page; dashboard reading the API; Neon on Vercel (owner action).
- 2026-12-09 `/sign-in` (Google and GitHub buttons only when keys exist, magic link with sent state, continue as guest, error state), `Input` primitive, Better Auth react client, dashboard account row with sign out. e2e `auth.spec.ts` (guest flow, magic link request) green; all 4 e2e green.
- 2026-12-09 Workers: `apps/sync` DocRoom (y-partyserver `YServer`, hibernation, snapshot row in DO SQLite written on debounced `onSave`, loaded in `onLoad`); `pnpm --filter @arture/sync smoke` shows two clients syncing and the doc surviving a `wrangler dev` restart. `apps/agent` `ArtureAgent` on `AIChatAgent` behind `runtime.ts` (swap to Think in Phase 2 needs agents >= 0.35.1), `model.ts` roles with the mock model unless `AI_LIVE=1`, gateway ids via AI Gateway; `pnpm --filter @arture/agent smoke` gets the mock hello turn over WebSocket. Neither is deployed (needs a Workers-scoped Cloudflare token).
- 2026-12-09 `.env.example` (web) and `.dev.vars.example` (sync, agent) with key names only; README quick start with per-app URLs, smoke and e2e commands; `NOTICE.md` (fonts, icons, licences by group, no GPL/AGPL). CI now runs `pnpm check` (includes the dependency rules) and a web job that builds and runs the Playwright e2e.
- 2026-12-09 `packages/ui` primitives: menu and context menu, select, tabs (panel underline), dialog (sm/md/lg), toast (sonner, unstyled and mapped to tokens), command palette (cmdk inside the Radix dialog), resizable (react-resizable-panels 4, hairline handle that turns ring on hover/drag). All in `/app/_design` (screenshots checked light and dark). Dashboard delete now uses a Dialog plus a toast; e2e covers cancel and confirm. CI: PGlite tests get a 30s timeout (slow shared runners).
- 2026-12-09 `pnpm shots [baseURL] [themes]` (`apps/web/scripts/shots.mjs`): landing, dashboard, gallery, sign-in per theme in light and dark at 2x into `apps/web/test-results/shots`. It caught Citron falling back to a serif: `--font-dm-sans` was never defined, which made the whole `font-family` invalid. DM Sans and DM Mono now load through `next/font` (not preloaded) and the theme vars fall back to Geist. `eval`, `ai:live` and `ai:record` moved to Phase 2, since they need the agent loop.
- 2026-12-09 fresh-clone run of the exit check found three gaps, now fixed: CI typecheck had no `PageProps` (web `typecheck` now runs `next typegen` first); `pnpm dev` crashed because both workers took the same inspector port (sync 9230, agent 9231); the Next dev badge covered the dashboard mode switch (moved to bottom right).
- 2026-12-09 Phase 0 exit: fresh clone of `rebuild`, `pnpm i`, `pnpm env:sync`, one `pnpm dev` serving web (3000), sync (8787) and agent (8788); both worker smokes pass; guest sign-in, then Ink + dark persist across reload with no page errors. CI run 48249084551 green (check, then web build plus Playwright e2e). Preview `/api/health` returns 200.
- 2026-12-09 dashboard home rebuilt to PLAN 10.2 (`apps/web/src/dashboard/*`):
  - sidebar with search, Home/Recent/Starred, honest Soon items and a real storage meter;
  - top bar with Import, a New menu of every format, and an account menu that now holds theme and mode;
  - hero with prompt box, kind chips, size picker, quick ideas and a continue-editing card showing the last draft;
  - Start a design row with drawn previews of each format, plus a lighter Coming to Arture row;
  - Recent grid/list with All/Starred, sort, and a more menu and right-click menu (open, rename, duplicate, star, delete);
  - Cmd+K palette (designs, create, appearance), custom-size dialog, file drop with an honest not-yet message;
  - returning users see Recent above the format row; mobile gets a swipe row.
  Fixed while reviewing: account menu crash (Slot received two children), a stray line under thumbnails (image box not keeping its ratio), the dot-grid mask fading the thumbnail. e2e updated (star, duplicate, palette, delete) and green.
- 2026-12-09 component skin and review fixes: controls get a raised skin (hairline edge plus a 1px lip, `--shadow-ctl`, `--shadow-ctl-accent`, inputs sunk with `--shadow-well`; panels stay flat), sidebar on `bg-subtle` with a raised active item, segmented control with a raised thumb. Dashboard fixes from the visual review: search moved to a centred top-bar field, hero columns share one top line, dev note moved into the submit tooltip, native size select replaced by `Select`, kind divider, trailing New design tile in Recent, one section rhythm (`mt-12`, titles `mt-4`), meta text to `fg-muted`, no shadows on thumbnails, stronger dot grid. Old brand logo pending: Cloudinary is not reachable from the container, owner to attach the file.
- 2026-12-09 brand: the original Arture AR monogram traced to SVG (`apps/web/src/components/logo.tsx`, `--brand` #3d83f3) and used in the sidebar, mobile top bar, marketing header, sign-in and the favicon (`app/icon.svg`). The default theme (id `graphite`, shown as "Arture") now takes its accent, ring, selection and highlight from the logo blue, with blue-tinted neutrals; the other themes are unchanged.
- 2026-12-09 landing rebuilt toward PLAN 9.2 (`apps/web/src/marketing/*`, `app/(marketing)`):
  - motion engine: one scroll listener writes `--p` per `<Scene>`; ramps, windows and steps live in `landing.css`; reduced motion and mobile pin scenes jump to the final state.
  - sections: hero with a GET prompt form that pre-fills the dashboard prompt (`/app?prompt=`, e2e added); a pinned 5-step MiniCanvas demo (describe, draft layers, refine, approve, every format) labelled as an agent preview; real product shots from the running app (`marketing/shots/*.webp`, light and dark); a pinned suite scene with giant serif words (Design shows the real editor, the others are marked Planned); an agent section where hovering a proposal outlines its target; an asymmetric details bento (local saving, live theme switch, real shortcuts, MCP marked Planned); FAQ with JSON-LD; closing CTA; footer with an oversized wordmark.
  Still open for 9.2: proof strip, templates marquee, Lighthouse budget check.
- 2026-12-10 paper + vermilion palette for the default theme (`packages/ui/src/styles/themes.css`, `--brand` in tokens), logo and favicon in ink. Landing rewritten as an editorial desk (`apps/web/src/marketing/*`): hero where design fragments, a swatch fan, a set square and a pen path converge into a poster on scroll with pointer parallax; pinned scenes Design (real editor shot), Prompt (typed prompt, poster assembles layer by layer), Approve (struck-through proposal with Accept / Keep mine), Resize (threads draw to story, slide, banner) and a horizontal Suite track; giant words rise letter by letter. Header gets a paper bar on scroll; product shots re-captured in the new palette; landing e2e now covers the CTA and `/app?prompt=`. Checked light, dark and mobile screenshots; e2e 5/5.
- 2026-12-10 crisper chrome: radius scale cut to 1/2/3/4/6 px (`packages/ui/src/styles/tokens.css`), pills on the landing and dashboard suggestion chips made square, raised surfaces and landing sheets in warm paper instead of pure white; artboards stay true white for colour accuracy.
- 2026-12-10 landing Design scene is now a live scripted editor (`apps/web/src/marketing/studio.tsx`): one repeating Motion sequence, every step with an explicit start value so each loop restarts clean. The agent cursor marquees a wireframe and the layers wipe in, then your cursor drags the headline, scrubs its size 96 to 120, picks a swatch, and the agent leaves a comment pin; the tool rail follows and ink dots wake around the active cursor. Targets are measured from never-transformed elements and re-measured on resize; it runs only in view and shows the finished poster under reduced motion. `Pointer` moved to `marketing/pointer.tsx`.
- 2026-12-10 Suite section rebuilt as a hairline grid of five live tiles (`marketing/suite.tsx`, `demos-agent.tsx`, `demos-media.tsx`, shared loop in `marketing/loop.ts`): Assistant (prompt types, steps tick, three formats appear, you accept), Photo (crop drag, exposure slider), Video (trim a clip, agent adds captions, playhead and timecode run), Docs (title types, slash menu inserts a table), Flows (run, a token travels elbow connectors, nodes complete). Each is labelled Agent in preview or Planned. Photos and clips use `Slot` placeholders (hatch plus file name, `marketing/slot.tsx`); drop real files in `public/landing/` and pass `src`. Demos isolate their stacking so cursors never cover the header, and cursors start hidden.
- 2026-12-10 `packages/templates`: twelve original templates as code across six formats (posts, story, slides, A4, banner), each an op batch built with a small kit and applied through `applyOps`; tests check every one applies cleanly and stays on its page. Engine text layout now honours `\n` hard breaks and letter spacing (`render/canvas2d.ts`, new `tests/render/text.test.ts`). Instrument Serif (OFL) added to `public/fonts`. Still open: eight more templates, thumbnails, dashboard flow.
- 2026-12-10 dashboard templates: a Templates rail (`dashboard/templates.tsx`) with engine-drawn thumbnails (`dashboard/template-thumb.tsx`), first-visit home shows a featured template where the latest draft will later sit, sidebar Templates jumps to the rail. A doc created from a template stores its slug (`lib/local-docs.ts`); `editor/doc.ts` seeds the first page with `applyOps` and clears history, so undo starts empty. Shared canvas font loader (`lib/canvas-fonts.ts`) registers Geist and Instrument Serif. New e2e: a template opens as an editable 1920 slide with undo disabled; e2e 6/6.
- 2026-12-10 landing Templates scene (`marketing/templates.tsx`): a numbered hover list whose preview trails the pointer and slides its strip to the hovered row (Motion port of HoverProjectCards from the owner's gsap-x-framer repo), plus two reels of every template that run only on screen, pause under the pointer and stop under reduced motion. Thumbnails come from the engine, loaded lazily so the landing bundle does not carry it (`components/template-thumb.tsx`). `/app?template=<slug>` opens a fresh copy once. Hero and closing CTAs share `Cta` with a magnetic pull (`marketing/magnetic.tsx`). e2e 7/7.
- 2026-12-10 suite tiles filled: Photo and Video now show engine-drawn templates instead of hatch placeholders (the reel is cut from three of our templates as a filmstrip), Video gains a timecode ruler, music track and an export row, Docs gains a checklist and a hairline page instead of a drop shadow. DocDemo moved to `marketing/demos-doc.tsx`; `Slot` and its CSS removed as unused.
- 2026-12-10 review fixes (code-reviewer pass on today's diff): `openDoc` takes an abort signal and a cancelled open never seeds, so a strict-mode double mount can no longer write two first pages into the same IndexedDB doc (true for blank docs before templates too); template thumbnails render only near the viewport, drop failed or fallback-font renders from the cache, and the font loader retries after a failure; `Magnetic` keeps its wrapper under reduced motion (no remount); an unknown `?template=` is cleared; demo loops restart on 40px width steps, not every resize frame. `@arture/ui` is marked side-effect free except CSS, so `cn` no longer pulls every Radix primitive into the landing: first-load JS 362 KB to 283 KB gzip, of which about 157 KB is React DOM and the Next runtime. Follow-up: landing still above the 120 KB budget in PLAN 15; look at Motion and Lenis splitting.
- 2026-12-10 templates reach 20 and stop looking alike: five more OFL families for the canvas (Bricolage Grotesque, Fraunces, Syne, Anton, JetBrains Mono, from Fontsource, in `public/fonts`), the kit names them (`FONTS` in `packages/templates/src/kit.ts`), five existing templates re-set, eight new ones in `bold.ts` and `quiet.ts` (gig poster, release post, flash sale banner, swiss exhibition A4, cafe story, talk title, quote card, metrics slide), catalogue ordered so neighbours differ. Dashboard rail is five across. Photos: Unsplash is not reachable from the build container, so photo templates wait for the host to be allowed or for files in `public/templates/`.
- 2026-12-10 audit fixes from a visual review: hero fragments are now real engine-drawn templates instead of ghost words; panel and prop drop shadows replaced by hairlines (`.sheet`, `.object`, landing mocks); templates list rows carry a thumbnail; FAQ numbered 07 with a sticky intro and link, first answer open; footer gains an Explore column and shows the whole wordmark; dashboard drops the empty "No designs yet" box on first visit (the featured template and rail fill it). Phone hero hides the You cursor and Brand kit chip that collided with copy. Left for later from the review: editor layers panel and status line, alternating chapter layouts, lead Video tile in Suite.
- 2026-12-10 `packages/assets`: the built-in library is generated from npm at `pnpm library` (runs before dev and build) into the gitignored `apps/web/public/assets/library`: 20,227 items from Lucide, Tabler, Phosphor and MingCute (one-colour icons flattened to a single path, chunks of 300) plus Fluent flat stickers and flat colour illustrations (SVG files); index is 80 KB gzip. 36 original shapes in code. Client search ranks exact, prefix and tag matches with synonyms, filters by kind, set and style and suggests related words. Engine: path nodes take a `viewBox`, gradients, drop shadow and layer blur render, images honour fill, fit and crop.
- 2026-12-10 editor Insert panel (`apps/web/src/editor/insert/`): rail buttons open Elements, Icons, Stickers and Text styles beside the canvas; search runs on the deferred query with style and set filters, related-word chips, result counts, idea chips and idea-led grids when empty, 120 more tiles per scroll. Click inserts at the view centre and cascades repeats, drag drops at the pointer; mono icons become path nodes, stickers become image nodes (canvas now draws images through `lib/images.ts`); eight text presets across the seven canvas families. e2e covers search and insert.
- 2026-12-10 editor chrome pass: labelled rail (Design, Elements, Text, Icons, Stickers) with a press and settle animation, drawing tools and zoom in a floating dock that steps aside while dragging, a context bar that follows the selection (colour, font, text size, duplicate, layer order, delete; positioned from `Viewport.onPaint`, not React state), right panel is inspector over a layers list with hide and lock, Templates tab opens a template as a new design, item counts removed. Phones: rail becomes a bottom bar, panels open as a sheet, inspector hides. Landing suite grid no longer widens the page on phones (was 1130px wide at 390). New `actions.ts` (duplicate, reorder, delete, also Mod D and Mod [ ]), `draw.ts`. Left: page strip, layer rename and drag reorder.
- 2026-12-10 editor top bar: drawing tools move from the floating dock into the centre of the header, zoom, undo, redo and colour mode on the right, and an Export button that renders the page at 2x and downloads a PNG (`editor/export.ts`; checked: Night shift exports at 2160 by 2700 with its fonts). Icons are thinner (1.25 absolute) and each rail and tool icon has its own hover motion (pointer nudges, hand waves, frame turns, smile blinks, export arrow drops), off under reduced motion.
- 2026-12-10 typography and effects: 28 more open licence families (1.3 MB total, latin, `public/fonts/cat-*`) in `lib/font-catalogue.ts`, loaded per family on first use and before a doc opens; font picker popover in the context bar with search and Sans, Serif, Display, Script, Mono filters, every name drawn in its own face (new `Popover` in `@arture/ui`); Text panel grows to 17 styles in two groups; inspector Fill gains solid or gradient with six duotone presets, colour stops and angle, Effects gains opacity, shadow presets (soft, hard, lift) and layer blur. `on` helper moved out of `viewport.ts` to keep it under the cap.
- 2026-12-10 photos: `GET /api/photos` (Hono, `server/photos.ts`) searches Unsplash, Pexels and Pixabay in parallel with keys server-side, zod-normalises, interleaves providers, survives one failing and caches at the edge for an hour; `POST /api/photos/place` accepts only provider CDN urls, pings the Unsplash download endpoint and copies the photo to Cloudinary by signed remote upload under a stable public id (stored once), falling back to the provider url. Photos tab with debounced search, idea chips, masonry, infinite scroll, author credit on hover, skeletons and an error state. Tests mock fetch (3). Not verifiable here (provider hosts blocked): needs PEXELS_API_KEY, PIXABAY_API_KEY, NEXT_PUBLIC_UNSPLASH_CLIENT_ID and CLOUDINARY_* in the Vercel project for previews.
- 2026-12-10 review fixes (code-reviewer on 80b84dc..HEAD): `/api/photos/place` needs a session (the editor signs guests in anonymously and retries) and only pings `api.unsplash.com` tracking urls, closing a key leak and SSRF; search errors name providers only; a photo that cannot be copied says so in a toast; duplicate skips children whose frame is selected; reorder undo labels name all four moves; insert cascade checks positions in one pass; the context bar re-places itself when its controls change width. Tests: place needs a session, foreign track and url rejected. Left from the review: renderer shadow is clipped on rounded images, top-k search, font picker loads every family on open.
- 2026-12-10 templates use the library: the kit gains `shape()` (any of the 36 shapes by name), linear gradients and soft, hard and lift shadows; templates may now import `@arture/assets` (check-deps updated). Eight circle motifs became a scalloped badge with a heart, an arch with a squiggle, a flower, a gradient blob with a leaf and shadow, a sharp burst, a gradient sun burst, a gradient sunrise and an asterisk.
- 2026-12-10 editor extras: moving top-level layers snaps edges and centres to the page and siblings within 6 screen px, with red guides across the canvas (Alt skips; `editor/snap.ts`, 3 tests); overlay drawing moved to `editor/overlay.ts`. Layers rename on double click and reorder by drag within a parent (one `reorder` op). Rounded images now cast their shadow (renderer draws an offscreen shadow caster before the clip). Font picker loads each face only when its row scrolls into view.
- 2026-12-10 pages: engine gains `duplicatePage` (fresh ids, placed after the source) and `removePage` (never the last), and `addPage` takes an `after` page; all undoable (2 tests). Editor shows a page strip under the canvas with live thumbnails drawn straight to small canvases a beat after edits, add, duplicate and delete per page (always shown for the current page on touch), and the viewport switches pages with `setPage`, falling back to the first page if its page is undone away. Insert, inspector, layers, drop and export follow the current page. `snapTargets` moved to `snap.ts` to keep the viewport under the cap. e2e covers the strip.
- 2026-12-10 renderer effects: each shadow is now its own pass cast by the node's silhouette (first fill, or strokes, or the image box) drawn far off the page, then the node is drawn once without a shadow. A shape with fill and stroke casts one shadow, several shadows stack, rounded images keep theirs without a special case, and several blurs chain in one filter (`drawWithEffects` in `render/paint.ts`, test updated). Closes the last two renderer items from the review.
- 2026-12-10 photos without keys: `GET /api/photos` returns which providers have no key (env names only) and skips the edge cache when it has nothing; the Photos panel tells "not connected yet" (names the keys), "could not load" and "no photos for x" apart, and the copy toast says when Cloudinary is not configured. New `pnpm env:vercel` (`scripts/env-vercel.mjs`, shared `parse-env.mjs`) pushes the photo and Cloudinary keys to Vercel by stdin once `VERCEL_TOKEN` is in `.env`. Test: no keys names them, is not cached, calls no provider.
- 2026-12-10 editor commands: one registry (`editor/commands.ts`) drives keyboard shortcuts (matched by physical key), the right-click menu, the Mod K action palette (also a header button) and a More menu on the selection bar, with platform key labels. New: align to page or selection (six ways), distribute, group and ungroup that keep positions and order (`arrange.ts`), copy, cut and paste through the system clipboard with an internal format (same page steps 24px, another page keeps the place; plain text becomes a text layer; image files say uploads are coming) (`clipboard.ts`, duplicate now shares it), lock and hide toggles, page commands, and drag to reorder pages. Selection bar: order moves into More, font button narrows on phones, bar capped to the canvas width (it overflowed by 38px at 375). Esc in a menu no longer clears the selection. Tests: 5 unit (align, distribute, group round trip, paste, key matching), e2e for menu, palette and phone fit.
- 2026-12-11 text editing: engine text layout rewritten (`render/text.ts`) for mixed runs (font, weight, size, colour, italic, underline, spacing per run), word breaks from `Intl.Segmenter` (scripts without spaces), no break where a style changes mid-word, CSS-like line boxes so mixed sizes share a baseline and the DOM matches the canvas, right-to-left paragraphs laid from the right, underline, and a per-node layout cache cleared when fonts load. `normalizeRuns` and `replaceText` keep styles around plain-text edits (the `text` op and the inspector use it). Editor: double-click, Enter, or a new text box opens a Tiptap 3.35 editor (core, MIT; one mark carries the whole run style) laid over the layer at the same zoom, rotation, box and line boxes (pixel diff against the canvas render at 200% shows no change); Esc or clicking the canvas closes, edits commit at idle and on close as one undo step, Mod Z stays inside the editor while it has focus, Mod B, I and U toggle, an emptied text layer is removed. The selection bar styles the selected characters while editing (whole layer when nothing is selected) and gains bold, italic and underline; auto-size text refits its box after edits (`text/fit.ts`). Viewport trimmed to 399 lines (snap maths to `snap.ts`, handles to `geometry.ts`). Tests: 6 layout, 2 run helper, 2 doc conversion, e2e for in-place editing, mixed bold, one-step undo and empty removal. Not verified here: Devanagari and Arabic glyphs (no such fonts in this container), real IME input (ProseMirror composition is relied on).
- 2026-12-11 uploads: `assets` table (workspace, sha256 unique, url, size, dimensions; migration `0001_assets`), `/api/uploads` list, `sign` (type and size checked, returns the existing asset for a known hash, or names the missing Cloudinary keys) and `complete` (accepts only our cloud url for that workspace and hash). Session middleware and personal workspace moved to `server/session.ts`, Cloudinary signing shared in `server/cloudinary.ts`. Client: `lib/blobs.ts` (IndexedDB), `lib/images.ts` resolves `local:` refs and aliases the decoded image to the CDN url so the swap does not flash, `editor/upload.ts` (hash, size check, place at the drop point, background sync on add and when a design opens). New Uploads tab (upload button, drop area, this-device badge, cloud keys note, skeleton and empty states); files dropped on the canvas or pasted are placed. Tests: 2 server (missing keys, sign, foreign url refused, complete, dedupe, workspace isolation), e2e for upload, refusal, reload from the device and drop. Not verified here: the real Cloudinary round trip (host blocked in this environment).
- 2026-12-11 export: Export opens a dialog (format PNG, JPG, WebP, SVG or PDF with a one-line hint, size 1x to 4x with pixel dimensions, this page or all pages, transparent background for PNG and WebP; last choice remembered; also Mod Shift E and the palette). Raster uses the canvas renderer (page preview can now swap the background); several pages zip into one download. SVG writer (`editor/export/svg.ts`) and vector PDF writer (`pdf.ts`, `pdf-text.ts`) share outline helpers (`shapes.ts`); the engine exports `drawLocal` so a single node can be rasterised. Exports wait for every image and font (`images.ready`, catalogue and canvas font files unified in `fontFile`, including real italic files). Checked: six templates exported to PNG, SVG and PDF; Chromium's render of the SVG differs from the PNG on 0.01 percent of pixels, poppler's render of the PDF on 0.2 percent at most, and pdftotext reads the text in order. New deps: pdf-lib 1.17.1, fontkit 3.0.0, fflate 0.8.4 (all MIT), PDF code loads only on export. e2e: PNG size, SVG text and fonts, two-page PDF with page size and text, zip for all pages. Not yet: PPTX (Phase 4), selection-only export, a worker for very large pages.
- 2026-12-11 dashboard: dropping or importing images creates a design with one page per image at the image's size (long side capped at 4000), the file kept on the device and synced like an upload; PDF, PowerPoint, Word, spreadsheet, video and SVG files get "X import is coming later". Thumbnails were blank for designs opened but not edited (only edits re-rendered them); they now render once on open and again when fonts or images arrive, and opening alone no longer moves a design to the top of Recent. New `/app/settings` with Appearance (theme cards, light, dark or system), Account (sign in or out) and Storage (designs and space on this device), linked from the account menu and the sidebar. e2e: import, honest refusal, thumbnail without edits, settings theme and mode surviving reload.
- 2026-12-11 ask arture: agent runs a scripted mock model (`apps/agent/src/script.ts`) that calls the client tools `read_doc` then `apply_ops` (`tools.ts`, system prompt), origin allowlist `WEB_ORIGINS` with CORS on `routeAgentRequest`; web `/api/config` returns `AGENT_HOST` (localhost:8788 in dev), `editor/ask/` dock (Mod J or header button) over `useAgent` and `useAgentChat`, tools run on the engine with origin `ai` so each run is one undo step, tool steps show an Undo, not-connected and unreachable states behind an error boundary so a down agent never breaks the editor. e2e `ask.spec.ts` (full loop and unreachable). Follow-up: ticket auth, live models, streaming per-op apply.
- 2026-12-11 sweep fixes from qa-walker and visual-reviewer: canvas stays fitted through layout changes until the user zooms or pans and keeps its centre when panels open (`viewport.ts`, types to `viewport-types.ts`), Night shift halftone is one path instead of 49 layers, layers fall back to readable names (text shows its first line, inserted elements capitalised), Ask dock marks undone steps and closes on Escape, placeholder contrast, phone title no longer pushes the save dot onto the chat button, phone dashboard gets a menu button that opens the sidebar as a sheet. Checked not bugs: template thumbs blank only in full-page capture, Social post tile opens (reviewer clicked before hydration), guest 429 is Better Auth's rate limit. Unknown `/app/d/<id>` opens a new blank design on purpose (designs are local-first).
- 2026-12-11 india pass: 16 Indian script families (Baloo for display, Anek for banners and body; Devanagari, Tamil, Telugu, Kannada, Malayalam, Bengali, Gujarati, Gurmukhi) shipped as Fontsource script plus latin files under one family with unicode ranges (`lib/indic-fonts.ts`, `public/fonts/ind-*`); engine `setFontFallbacks` so any run falls back per character to Geist (the rupee sign, which most latin families lack) then Anek per script, the same chain in the text overlay, SVG export (`@font-face` with unicode-range) and PDF export (per-character font pieces; fontkit core now registers the Indic and Universal shapers, without which conjuncts and vowel signs came out wrong); docs load the fallback face for any script they contain, also after agent or paste edits; font picker gets an Indian tab with a sample word per script; Text tab gets an Indian languages group and a rupee price preset. Templates: 9 new (Tamil tiffin menu, Hindi thali, Hindi Diwali sale, Malayalam Onam offer, Telugu and Tamil ward candidate banners, Kannada voter awareness, Marathi Ganeshotsav, Bengali Durga Puja; candidates, wards, shops and symbols are made up), existing ones moved to India (Mumbai launch, New Delhi studio, Bengaluru hiring, rupee prices, Indian cafe menu). Agent system prompt defaults to rupees and the user's script. Checked: PDF vs PNG differs on 0.06 to 0.38 percent of pixels (antialiasing), SVG on 0.007 percent or less; e2e `indian script templates export as vectors`. Follow-up: the PDF invisible text layer is latin only, so Indian text in PDFs is not searchable yet.
- 2026-12-11 india pass 2: 6 more templates (Malayalam and Kannada ward banners from one `banner()` builder, Hindi public meeting poster for an independent candidate, Telugu biryani menu, Gujarati farsan offer, Punjabi dhaba menu; `india-election.ts`, `india-menus.ts`), 35 in all; dashboard rail gets filters (All, Festivals, Food, Elections, Sales, Business) matched on tags (`templates/src/categories.ts`, test that each has at least 3); app chrome font stack gains a "UI Indic" family (`app/indic.css`, Anek script files by unicode-range, loaded only when that script shows) so layer names and inputs shape Indian text on machines without system Indic fonts. e2e `template filters narrow the rail`, 20 of 20. Landing FAQ: what works today brought up to date, Ask Arture no longer called a later phase, new answer on Indian languages.
- 2026-12-11 element library: shapes go from 36 to 91, each with a category (basic, badge, frame, divider, arrow, callout, nature, indian, decoration, pattern), search tags and a one-line `use` hint for designers and the agent; new Indian motifs (diya, kalash, mandala, rangoli, paisley, toran, marigold string, temple arch, kite), frames, dividers, badges (seal, rosette, shield, price tag, ticket, stamp), callouts and patterns (`packages/assets/src/{geo,shapes,marks,motifs}.ts`); occasion and Hinglish synonyms (diwali, holi, eid, wedding, shaadi, chai, mithai, election and more) map to our shapes and the Fluent stickers (`synonyms.ts`); library build adds Fluent emoji categories as search words; Elements tab groups shapes by category when nothing is typed (`insert/groups.tsx`). Checked: contact sheet of all 91 shapes, ribbon banner winding and mandala centre fixed.
- 2026-12-11 design language: engine `lint()` grows from 6 to 12 checks measured with real text layout (off page, empty, tiny and small text, contrast against the shape actually behind the text with opacity mixed in, overflow, orphan words, tight margins, overlapping text, more than 3 fonts, weak hierarchy, more than 6 colours), each an error or a warning (`packages/engine/src/lint.ts`); templates get a design kit the agent can read: 24 palettes with roles (bg, surface, ink, muted, accent, pop) and tags, all tested for contrast, 28 type pairings (latin and one or more per Indian script), a 5 step type scale, 12 house rules that name their lint check, and `designKit(query, script)` (`packages/templates/src/design/`); every template carries a look (editorial, bold, minimal, playful, traditional, corporate, retro, luxury, civic); 12 more OFL Indian families for range beyond Baloo and Anek (Rozha One, Yatra One, Kalam, Tiro Devanagari Hindi, Tiro Tamil, Tiro Telugu, Tiro Kannada, Kavivanar, Ramaraja, Manjari, Galada, Rasa) with display, text or fallback roles; inspector shows a Design check for the page that selects the offending layer (`editor/design-check.tsx`). All 35 templates fixed from a visual review and the lint run: 44 issues (24 errors) down to 0 errors and 2 warnings.
- 2026-12-11 eight templates for the missing looks, 43 in all: wedding invite (forest and gold, Cormorant Garamond with Tiro Devanagari Hindi), Eid greeting (midnight, Playfair), Holi party (Yatra One with Unbounded), chai stall board (Kalam and Caveat on chalkboard), video thumbnail at 16:9 (Anek with Anton), coaching admissions ad (Plus Jakarta Sans on powder blue), riso Kavi Sammelan (Rozha One with JetBrains Mono), seventies record fair story (Abril Fatface) (`celebrate.ts`, `creator.ts`); kit gets the faces they use; rail gains an Events filter. Tests: every look has at least 2 templates and none more than a quarter, neighbours in the rail never share a look, every template passes the design lint with no errors. Design check now stays at the bottom of the inspector whatever is selected, so picking an issue keeps the list in view; e2e `design check flags a layer moved off the page`, 21 of 21.
- 2026-12-11 agent design tools: three more browser-run tools, `design_kit` (palettes, pairings and pixel sizes from the type scale for this page), `find_elements` (shape search with the use hint per shape, occasion words included) and `add_element` (place a named shape as one undo step); `read_doc`, `apply_ops` and `add_element` now return the page's design issues so the model fixes them before it finishes (`editor/ask/tools.ts`, inputs in `packages/schema/src/tools.ts`); system prompt carries the condensed house rules; Ask panel shows the new steps. Tests: `tests/editor/ask-tools.test.ts`, and `apps/agent/tests/prefix.test.ts` holds system prompt plus tool schemas under 10,000 characters (7,484 now, about 1,900 tokens). e2e 21 of 21. Follow-up: the scripted mock still only reads and adds a heading; live model runs wait for owner go-ahead.
- 2026-12-11 `packages/ai-client`: tool schemas, system prompt and the tool runner move out of the apps (`src/tools.ts`, `src/run-tool.ts`) so the Worker, the web app and headless evals share one implementation; the runner takes an optional measuring context (canvas in the browser, estimates in node); check-deps lets ai-client import assets and templates.
