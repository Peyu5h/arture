# Progress

Current phase: 0 (not started). Branch: `rebuild`.
Tick items as they land, in the same commit as the work. Add one dated line to the log per working session.

## Owner actions (not for the agent)

- [ ] Set cloud agent environment secrets when Phase 2 live runs are needed: `AZURE_OPENAI_API_KEY`, `AZURE_OPENAI_RESOURCE`, deployment names for `AI_ROLE_ROUTER` (nano class) and `AI_ROLE_WORKER` (mini class). Optional: Unsplash, Pexels, Google and GitHub OAuth.
- [ ] Rotate the Cloudinary secret and any Pexels, Pixabay or Unsplash keys that were exposed through `NEXT_PUBLIC_` variables in the old app.
- [ ] Confirm or override the defaults in PLAN.md section 19 (landing look, accent, domain, old data).
- [ ] Later: Cloudflare account and Neon project for preview deploys; code-signing certificates for desktop.

## Phase 0. Foundation

- [ ] Create `rebuild` from `main`; set git identity and `core.hooksPath .githooks` (HANDOFF.md); push
- [ ] `pnpm env:sync` copying keys from the committed root `.env` into per-app gitignored files
- [ ] Salvage per PLAN 18.1 into `docs/legacy-salvage.md` (presets, taxonomy, filter catalogue, demo content, stock route notes)
- [ ] Remove the old app files listed in PLAN 18.1; new `.gitignore` (node_modules, .dev.vars, .wrangler, dist, .turbo, playwright output, `.ai-spend.json`, `.claude/settings.local.json`)
- [ ] pnpm workspace, Turborepo, Biome, `tsconfig.base.json` (strict), Vitest workspace, Playwright config; root scripts `dev`, `check`, `test:e2e`, `bench:engine`, `eval`, `ai:live`, `ai:record`, `shots`
- [ ] Package dependency-rule lint script (PLAN 5.2)
- [ ] `packages/schema`: Doc and Node types, zod schemas, Op union with layout primitives, `tmp_` id rules, fractional index helpers, JSON Schema export, test vectors
- [ ] `packages/ui`: `tokens.css`, `themes.css` (six themes, light and dark), fonts (Geist, Geist Mono, Instrument Serif for marketing), theme cookie and no-flash script, base primitives re-skinned (button, input, select, tabs, menu, tooltip, dialog, toast, command, resizable)
- [ ] `apps/web`: TanStack Start with Cloudflare Vite plugin; marketing placeholder route prerendered; `/app` shell `ssr: false`; `/app/_design` gallery
- [ ] `apps/api`: Hono Worker, Better Auth (guest, magic link to console, Google and GitHub when configured, passkeys, organizations), Drizzle schema and migrations, PGlite for tests, typed RPC client exported
- [ ] `apps/agent`: Agents SDK Worker skeleton, pinned versions, `runtime.ts` wrapper, `model.ts` with mock provider, hello turn over WebSocket
- [ ] `.dev.vars.example` per app; README with setup in under ten commands; `NOTICE.md`
- [ ] GitHub Actions: check, e2e smoke, size-limit, gitleaks
- [ ] Exit check: fresh clone, `pnpm i && pnpm dev`, guest sign-in, theme switch, CI green

## Phase 1. Engine and design editor

Spike gate (PLAN 6.9), results recorded below
- [ ] Spike 1 rich text layout (mixed runs, Devanagari, Arabic) vs DOM reference
- [ ] Spike 2 render: 5k nodes pan/zoom, drag in 2k-node doc
- [ ] Spike 3 Yjs + IndexedDB write and load cost
- [ ] Spike 4 AI run undo grouping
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
- [ ] Snapping and guides; nudge; align and distribute; group and ungroup; duplicate; z-order
- [ ] Text editing overlay with Tiptap; IME; undo routing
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
- [ ] Pages: add, reorder, duplicate, delete

Assets, templates, export
- [ ] Uploads via presigned R2 PUT, content-hash dedupe
- [ ] Stock photos (server-side Unsplash and Pexels), icons, shapes, curated fonts
- [ ] Brand kit model and panel
- [ ] Export PNG, JPG, WebP, SVG, PDF (multi-page, embedded fonts)
- [ ] Templates as code: 20 for M1 across at least 8 formats, thumbnail build script
- [ ] New-document flow from presets and templates
- [ ] Perf budgets verified with `pnpm bench:engine` and boot trace
- [ ] M1 exit review (PLAN 11, Phase 1)

## Phase 2. Agent v1

- [ ] Runtime wrapper on Think with pinned versions; ticket auth on connect; thread per document
- [ ] `model.ts` role map, AI Gateway, BYOK resolution
- [ ] L0 code intents; L1 router with structured output
- [ ] Client tools: `read_doc`, `apply_ops` (streaming partial input applied per complete op), `snapshot`, `ask_user`
- [ ] Server tools: `search_assets`, `brand_kit`, `generate_image`, `remove_background`, lazy `search_tools` and `execute_tool`
- [ ] Approval policy via `toolApproval`
- [ ] Skills: `design-generate`, `design-edit`, `brand-kit`, `layout-and-spacing`, `typography`, `color`, `resize-reflow`, `critique`; contract test
- [ ] Prompt layout for caching; 6k-token prefix ceiling test
- [ ] Chat dock UI: all part renderers, plan card, approval card, variants grid, ask-user card, suggestions, stop, resume, error reference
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

(record numbers here)

## Decision changes

(date, decision, reason, PLAN section updated)

## Log

- 2026-12-05 research (11 reports in `docs/research/`), PLAN.md, CLAUDE.md, commit hook and attribution settings written. No code yet.
