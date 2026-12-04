# 03 - Onlook & OpenDesign teardown

Read-only study. Clones: `/tmp/arture-refs/onlook` (main = **Onlook 2.0**, Electron), `/tmp/arture-refs/onlook-v1` (branch `v1`, the web/Next.js/Supabase product; cloned because it is the closest to our web target), `/tmp/arture-refs/opendesign`. Nothing was installed or run.

KEY FINDING: Onlook `main` is no longer the "Cursor for designers" web app. It is a **local-first Electron desktop app** that shows the user's real dev server in live frames on an infinite canvas and delegates AI to the user's **Claude Code / Codex** account (no own model, no sandbox). The web/Supabase/CodeSandbox/AI-SDK architecture lives on the `v1` branch. For our product: take UI/design-system and canvas-UX ideas from 2.0; take AI-chat/tool/streaming/persistence patterns from v1; take the "agent over REST + layer-id merge" idea from OpenDesign.

---
## 1. Stack & layout

### Onlook 2.0 (`main`)
- Bun 1.4.2 workspaces + Turborepo (`package.json`, `turbo.json`). Apache-2.0.
- `apps/studio` (only app, `@studio/app` v2.0.0): Electron 43.8, electron-vite 5, Vite 7, React 19.2 + React Compiler, TypeScript 7, zustand 5, `@xyflow/react` 12 (React Flow = the infinite canvas), CodeMirror 6, `motion` 14, zod 4, node-pty, `@stylexjs/stylex`, `@astryxdesign/core` 0.1.9 (Meta's "Astryx" design system), `@central-icons-react/round-outlined-radius-1-stroke-1.5`, `@fontsource-variable/inter` + `jetbrains-mono`, posthog, pdf-lib, `@anthropic-ai/claude-agent-sdk` 0.3.329, `@modelcontextprotocol/sdk`.
- `apps/studio/src/{main,preload,renderer,theme,instructions}`; `main/` is one dir per module (agent-host, canvas, frames, artifacts, workspace, tabs, server, mcp, ...).
- `packages/`: `events` (shared types + IPC channel table, no electron imports), `chat-ui`, `git-ui`, `onboarding-ui` (pure presentational), `i18n` (typed catalogs, ja/zh via LLM translate script).
- Tooling discipline worth copying: `bun run verify` = secrets scan, typecheck, unit+pty tests, lint (oxlint), knip unused, react-doctor, react-compiler bailout scan, i18n string check, build. Docs for agents: `AGENTS.md/CODING.md/ANTIPATTERNS.md/GLOSSARY.md`.

### Onlook v1 (`onlook-v1`, web)
- Bun workspaces: `apps/{web/client,web/server,web/preload,backend,admin}`, `packages/{ai,code-provider,db,models,parser,penpal,ui,fonts,git,...}`.
- `apps/web/client`: Next.js 16.0.7, React 19.2, tRPC 11, MobX (editor stores), Tailwind 4, next-intl, Vercel AI SDK `ai` 5 + `@ai-sdk/react` 2, xterm, posthog, Supabase SSR, freestyle-sandboxes.
- `packages/db`: Drizzle 0.44 on Supabase Postgres (`schema/{canvas,chat,project,subscription,user,domain}`), migrations in `apps/backend/supabase`.

### OpenDesign
- pnpm, single package. **Preact 10 (aliased as react)** + **Fabric.js 6** + Tailwind 4 + Vite 6 + Hono 4 (`@hono/zod-openapi`) on **Cloudflare Workers** with **D1 (SQLite)** and **R2** (`wrangler.toml`, `schema.sql`). jsPDF export. ~7.9k LOC total; tiny. Built on the proprietary-ish `@clawnify/app|db|services` runtime (hosting glue: collaboration headers etc.).

---
## 2. Editor architecture

### Onlook 2.0
- **Frames = real pages** (`WebContentsView`/webview per Frame, shared Chromium session `persist:studio-frames`). Not canvas-rendered, not a document model: the *user's code is the document*.
- Canvas doc is only for arrangement: `CanvasDoc {pages, nodes}` in `packages/events/src/canvas.ts`; nodes = frames, artifacts (HTML sketches), text, images, sections. All mutations are typed ops (`CanvasOp`: create/duplicate/move/resize/rename/reorder/set-text/remove/create-page/...), applied by a pure reducer (`main/canvas/document.ts`, "the reducer never reads a clock"), each op logged with author (`user|agent`) + prior state so `invertOp` gives undo. Agent and user share the same op log -> **undo/redo covers agent edits** (`undo_canvas`/`redo_canvas` tools).
- Persistence: `main/canvas/fs-backend.ts` = atomic-write snapshot file + append-only op log (`log.ts`), schema-versioned (`CANVAS_SCHEMA_VERSION`, "future" files are never overwritten).
- Camera: custom spring (`renderer/src/canvas/spring.ts`, stiffness/damping integrator), `camera.ts`, `snapping.ts`, `gestures.ts`, space-pan, zoom modifier. React Flow nodes for frames; overlays at `--studio-layer-canvas-overlay: 2000`.
- **Selection/inspection inside a Frame**: `preload/guest.ts` is injected into the user's page; it draws outlines/spacing bands in its own overlay (`data-studio-picker`), **never mutates the user's DOM** ("outlines are boxes in an overlay of ours"), reports `ElementEvidence` (DOM path, evidence) to the host over a typed channel. Pick -> chips in chat; double-click -> inline element chat (`canvas/InlineElementChat.tsx`). Margin/padding shading, measuring tool (`measureBetween`), hover reports.
- No layers panel / properties panel in 2.0: design edits are done by prompting the agent. (v1 had them, see below.) No multiplayer. Git worktree per Project is the "history"; one-press PRs.
- Export: HTML, PNG/JPEG (`capturePage`), PDF (`printToPDF` + pdf-lib).

### Onlook v1 (the visual editor most people mean)
- Iframe-per-frame of a CodeSandbox-hosted dev server (`packages/code-provider/src/providers/codesandbox`, abstract `Provider` in `types.ts`: read/write/watch files, terminals, tasks, git, pause/stop). Also a `nodefs` provider.
- **Source mapping**: `packages/parser/src/ids.ts` Babel-injects `data-oid="<id>"` into every JSX element; iframe DOM elements map back to source node by oid. `packages/penpal` (postMessage RPC) connects iframe preload script <-> editor: `onWindowMutated`, `onDomProcessed({layerMap, rootNode})`, `onWindowResized` (`penpal/src/parent.ts`). Layers panel is built from `layerMap`.
- Editor engine: MobX stores per concern under `components/store/editor/{engine.ts,action,history,frames,overlay,snap,style,text,move,insert,group,chat,sandbox,git,pages,theme,...}`.
- **Actions**: typed reversible `Action`s (`packages/models/src/actions/action.ts`: update-style, insert-element, remove-element, move-element, edit-text, group...). Applied to iframe DOM instantly (instant feedback) AND written to source via AST patch (`parser/code-edit`), debounced.
- **History**: `store/editor/history/index.ts` = `HistoryManager` undoStack/redoStack of Actions, `startTransaction/commitTransaction` batching (drag = one entry), push clears redo, `undoAction`/`transformRedoAction` helpers invert actions.
- Autosave: sandbox files written through provider; canvas/frames/chat to Postgres via tRPC. No realtime multiplayer.

### OpenDesign
- Fabric.js canvas per page (`client/hooks/use-canvas.ts`, 777 lines). Document = `pages.canvas_json` (Fabric `toJSON`), each object tagged with stable `layerId`.
- **Undo/redo**: per-page snapshot stack `{entries:[{json}], index}`, MAX_HISTORY 50, truncate-forward on push, `loadFromJSON` to restore; cross-page moves carry a `transfer` pair so undo spans both stacks (`historyStep`). Simple, robust, memory-heavy; fine for 1080px social graphics.
- **Autosave**: debounced (`use-designs.ts:288`), status `saved|pending|saving|conflict|error`.
- **Pseudo-multiplayer by 3-way merge**: save sends `base_canvas_json` + `canvas_json`; server/client `mergeCanvas(base, mine, theirs)` (`shared/canvas-merge.ts`) merges per-layer-per-property, returns 428 (missing base) / 409 (conflict + conflicting layer ids). Selection presence via `POST /api/pages/{id}/selection {layer_id}` -> platform shows who edits which layer. Humans and agents use the same endpoint. Nice, cheap pattern.
- Right sidebar = properties for the selected Fabric object (`components/right-sidebar.tsx`: layer order buttons, fill, stroke, font...). No real layers panel. Left sidebar = templates/uploads/brand kit.
- Templates: named fields (`fields.ts`), `{{var}}` in rich text (`rich-text.ts`), `POST /designs/{id}/fill`, shrink-to-fit `maxLines` (`lib/fit-text.ts`). Brand kits (colors, heading/body fonts, logos) exportable JSON.
- Agent dual-mode `?agent=true` (44px targets, no hover-only UI) - cheap and clever for computer-use agents.

---
## 3. AI layer

### Onlook 2.0: BYO agent behind one interface
- `main/agent-host/backend.ts` `AgentBackend` implemented by Claude Agent SDK and Codex app-server (`main/agent-host/appserver/`). `session.ts`, `sessions.ts`, per-Project sessions. No provider/model routing of its own: user picks model/effort (`session.setModel/setEffort`, `models.ts` aliases).
- **Everything normalizes to a typed event log** `StudioEvent` (`packages/events/src/events.ts`): `session.started`, `turn.started/ended`, `message.user`, `text.start/delta/end`, `thinking.start/delta/end`, `tool.start/update/end`, `permission.requested/resolved`, `usage.limits`, `session.retrying`... with monotonically increasing `seq`, `eventsSince(seq)` for replay/resume. Renderer *projects* the log into props (`reduce.ts`, `event-log.ts`); UI never sees SDK objects. Transcript persisted by a worker (`transcript-worker.ts`, journal + compaction). Transport = Electron IPC channels (`invoke|send|emit`) declared once in `packages/events/src/channels.ts`.
- **Prompts** all live in `src/instructions/` (README rules: "say what the user wants, not how; add to the user's setup; every question comes with a recommendation"). `context.ts briefing()` is appended to the system prompt (`systemPrompt.append` / `developer_instructions`). Parts: PRODUCT_CONTEXT, SHARED_WRITER_DIRECTIVE ("the user edits these same files while you work; re-read before editing"), FRAME_STATUS_GUIDANCE, voice/playbooks, memory, language, frame-quote, inspiration. Per-prompt context (element evidence, frame quotes) attached to the message, model-only.
- **Tools** (MCP server `studio`, defined with `tool()` + zod in `main/agent-host/studio-tools.ts`, `canvas-tools.ts`, `artifact-tools.ts`, `project-setup-tools.ts`; registry `tool-names.ts` `STUDIO_TOOLS` with `approval: auto|card|card-once-setup-verified` and `turnKind`):
  - Canvas/frames: `list_frames, create_frame, move_frame(s), duplicate_frames, rename_frame, reorder_frame, remove_frame(s), clear_frame_quote, set_frame_url, create_project_tab`
  - Inspect (the "see what you built" loop): `capture_frame` (screenshot), `read_frame` (DOM/text), `evaluate_in_frame` (JS via CDP)
  - Objects/pages: `create_text, create_section, set_text, create_image, list_pages, create_page, rename_page, reorder_page, move_nodes_to_page, delete_page, save_attachment`
  - Artifacts (self-contained HTML sketches): `create_artifact, read_artifact, set_artifact, import_artifact, place_artifact, fork_artifact`
  - History: `undo_canvas, redo_canvas`
  - Process/status: `server_running, frame_working, waiting_on, rename_project, suggest_next_tasks, get/save/run project setup, delete_project_file`
  - `frame_working` (call before each edit) + `waiting_on` drive live "in progress" badges on frames and a post-turn one-line-per-frame summary. Great UX.
- Tool results: tools call "sinks" into main which apply `CanvasOp`s through the same reducer as the user (so agent edits are undoable, attributed `author:'agent'`), returning `{ok, node}|{ok:false, reason}` text. Hard cap `MAX_CANVAS_OPS_PER_REQUEST`.
- Safety: agent only runs in a **git worktree copy** (`main/workspace/`), refuses elsewhere; `permission-grant.ts`, `shell-approval.ts`, `destructive-git.ts`; "pen" (`pen.ts`) = held/queued follow-up prompt while a turn is live (mid-turn policy: hold/join/send); `turn-watchdog.ts`.
- Sandboxes: none (local node-pty, dev servers on user's machine). Checkpoints: git worktree + commits; canvas undo via op log.
- Context/mentions: element picks -> chips (`ElementChips`, `FrameChips`, `AttachmentChips`), frame quotes, inline element chat, skills (`SkillToken`), connectors/MCP (`chat/connectors`), image attachments.
- Chat UI (`packages/chat-ui`): ChatPanel, ToolCalls/`tool-rows`, ToolApproval, TouchedFiles, QuestionSheet (agent asks structured questions with recommended answer), NextTasksCard, SetupStepsCard, UsageMeter, ShimmerText, CharMorphText, ChatScrollButton, StickyScrim, sticky-user-message + transcript-follow hooks.

### Onlook v1 (web, the one to mirror for Arture)
- `packages/ai/src/agents/root.ts`: `streamText` (AI SDK 5) with `stopWhen: stepCountIs(20)`, `experimental_transform: smoothStream()`, `experimental_repairToolCall` (own repair), Langfuse telemetry. Route `apps/web/client/src/app/api/chat/route.ts`: auth (Supabase) -> usage/rate-limit check (402 on exceeded) -> stream -> persist messages.
- **Routing** by `ChatType` (`CREATE|EDIT|ASK|FIX`): CREATE/FIX -> `openai/gpt-5`; ASK/EDIT -> `anthropic/claude-sonnet-4.5`; all via **OpenRouter** (`packages/ai/src/chat/providers.ts`), Anthropic prompt caching `cacheControl: ephemeral`, `transforms: ['middle-out']`. ASK mode gets only the read-only toolset.
  ```ts
  case ChatType.CREATE: case ChatType.FIX: return initModel({provider: OPENROUTER, model: OPEN_AI_GPT_5});
  case ChatType.ASK: case ChatType.EDIT: default: return initModel({..., model: CLAUDE_4_5_SONNET});
  ```
- **Tools** (`packages/ai/src/tools/classes/`, class-per-tool `BaseTool`/`ClientTool`): read-only: `list_files, read_file, bash_read, glob, grep, onlook_instructions, read_style_guide, list_branches, scrape_url (Firecrawl), web_search (Exa), typecheck, check_errors`; edit: `search_replace_edit_file, search_replace_multi_edit_file, fuzzy_edit_file, write_file, bash_edit, sandbox, terminal_command, upload_image`. **Client tools run in the browser** via `useChat({onToolCall})` -> `handleToolCall(toolCall, editorEngine, addToolResult)` with `sendAutomaticallyWhen: lastAssistantMessageIsCompleteWithToolCalls` (`app/project/[id]/_hooks/use-chat/index.tsx`): the model streams tool calls, the browser executes them against the sandbox provider, result goes back, loop continues. Edits write to sandbox FS -> HMR -> iframe updates ("instant feedback").
- `packages/ai/src/prompt/constants/{system,create,ask,shell,format,summary,suggest}.ts`: short system prompt ("expert React/Next/Tailwind design-engineer with great taste ... NEVER touch data-oid"), XML-wrapped context (`wrapXml`).
- **Context system** (`packages/ai/src/contexts/classes`): `file, highlight (code selection), image, error, branch, agent-rule` -> each `BaseContext` has `getPrompt/getLabel/icon`; rendered as chips in the composer. Conversation summary/title via cheap model; token counting (`gpt-tokenizer`).
- **Checkpoints**: on each user message `createCheckpointsForAllBranches` stores a git commit oid per branch in message metadata (`GitMessageCheckpoint`); "Restore" = `gitManager.restoreToCommit(oid)` after auto-committing "Save before restoring backup" (`store/editor/git/utils.ts`), multi-branch revert modal. Copy this: checkpoint-per-user-message + revert button on the message.
- Message queueing (`queuedMessages`) while streaming.
- Sandboxes: CodeSandbox SDK primary, Freestyle for hosting/deploy; provider abstraction allows swap.

### OpenDesign AI
No LLM inside. It is an **API for external agents**: `agent.md` (instructions for coding assistants), OpenAPI routes (`server/index.ts`), `GET /designs/{id}/fields`, `POST /designs/{id}/fill`, selection announcement, base/merge optimistic concurrency, `?agent=true` UI. Pattern: give agents stable `layerId`s and semantic template fields rather than raw canvas JSON.

---
## 4. Design system

### Onlook 2.0 (`apps/studio/src/theme/studioTheme.ts`, `REGISTER.md`, `renderer/src/styles.css`)
Dark-only, Astryx + StyleX, generated CSS (`theme/studio.css` via `astryx theme build`). Actual tokens:
```
--color-background-body:    #000000      --color-background-surface: #000000D9 (translucent + backdrop blur 16px on menus)
--color-background-muted:   #1a1a1a      --color-background-card/popover: #1f1f1f
--studio-ground: #262626 (window ground)  --studio-band: #060606 (top bar)
--color-background-gray:    #333333 (active/pressed chip)   --color-skeleton/track: #333333
--color-text-primary: #ffffff  --color-text-secondary: #acacac  --color-text-gray(tertiary): #929292  --color-text-disabled: #606060
--color-icon-primary: #fff  --color-icon-secondary: #929292  --color-icon-disabled: #606060
--color-border: #494949   --color-border-emphasized: #606060    --border-width: 0.5px (hairline!)
--color-accent: #ffffff (accent = white; on-accent #000)       --color-error: #f66
--color-overlay-hover: #FFFFFF0E  --color-overlay-pressed: #FFFFFF1C  --color-overlay: #000000CC
--shadow-low: 0 2px 5px #0000001A  --shadow-med: 0 4px 10px #00000080  --shadow-high: 0 8px 20px #00000080
--radius-element: 4px  --radius-container: 8px  --radius-page: 12px  --radius-chat: 8px
Canvas/selection hue: teal  #00deba (fill #002a23/#004036, ink #cbfff6);  info/artifact blue #53b8ff (fill #002a48)
git: ready #00c441, merged #c174ff, error #ff8ba7; P3 wide-gamut overrides for teal/blue
```
- Type: **Inter Variable** UI, **JetBrains Mono Variable** code; scale base **13px**, ratio 1.125 (so ~11/13/14.6/16.5). Headings weight medium. 
- Icons: **Central Icons** round-outlined, radius 1, stroke 1.5 (licensed to Onlook only; NOT reusable).
- Motion: buttons `transition: none` (instant); springs only for camera and morphs (`CharMorphText`, `MorphGlyph`, `useOrbMorph`), reduced-motion respected (`reducedMotion.ts`). Layers z-order tokens (`--studio-layer-*`).
- Buttons use `cornerShape: superellipse(1.5)` (squircle corners).
- Panel geometry (`renderer/src/layout.ts`): left panel 259, right/chat 307, rail 60, panel header 42, top bar via `WINDOW_BAR_HEIGHT`.
- **Why it feels sharp**: (1) near-black grounds that sit *close together* (#000/#1a1a1a/#1f1f1f/#262626) so separation comes from **0.5px hairlines (#494949)**, not tone or shadow; (2) monochrome: white is the accent, colour is opt-in and semantic (teal = canvas selection, blue = artifact, red = error only); chat panel is explicitly re-pointed monochrome; (3) small radii (4/8/12), tight 13px type, dense 42px headers; (4) shadows only on floating things (menus), heavy black alpha, never on panels; (5) translucent+blur menus; (6) no hover animation = feels instant; (7) strict, documented "register" of every value the design file doesn't specify (`REGISTER.md`), ordered CSS layers `reset < astryx-base < theme < app`.

### Onlook v1 (`packages/ui`: shadcn-style Radix + Tailwind 4, `tokens.ts`, `src/globals.css`)
- Radix primitives + shadcn components (button, dialog, dropdown, command, context-menu, resizable, tooltip, sonner, color-picker, ai-elements...). Icons: custom `Icons` + `@radix-ui/react-icons`. `motion` 12.
- Semantic HSL vars light+dark. Dark values (`.dark`/`[data-mode=dark]`):
```
--background-primary 0 0% 10% (#1a1a1a)   --background-secondary 0 0% 12% (#1f1f1f)   --background-tertiary/active 0 0% 20% (#333)
--background-toolbar-base 0 0% 0% / .85    --background-brand 171 100% 17%
--foreground-primary #fff  -secondary 67% (#acacac)  -tertiary 57% (#929292)  -quadranary 38% (#606060)
--border (dark) gray-700ish; --icon 57%; --icon-hover #fff
Light: --background-primary #fff, secondary 95%, tertiary 90%; --foreground-primary 10% (#1a1a1a); --border 90%; --border-active 67%; --radius .5rem
```
- Gray ramp (identical to 2.0): 50 #fff, 100 #c7c7c7, 200 #acacac, 300 #929292, 400 #787878, 500 #606060, 600 #494949, 700 #333, 800 #1f1f1f, 900 #1a1a1a. Plus red/blue/teal/green/yellow/purple 100-950 ramps (teal-200 #00deba; red-400 #FF5B82; blue-200 #90D1FF).
- Type tokens (`globals.css @theme`): title1 2.25rem, title2 1.5, title3 1.25, large 1rem/1.4rem, regular .9375, small .8125/1.3rem, mini .75, micro .6875 (with `-plus` medium variants); light weights (300) for regular/small = the airy-but-small look.

### OpenDesign (`src/client/styles.css`)
Warm-neutral, light default + `prefers-color-scheme: dark`, oklch-generated; tokens: `--background #fff / #100f0e`, `--surface-sunken #f7f7f5 / #222120`, `--canvas #edebe7 / #100f0e`, `--foreground #1b1a19 / #efeeed`, `--muted #646360 / #c0bdb9`, `--border #e5e3de / #2e2e2c`, `--primary` = ink (inverts in dark), accent coral `#df3656` for identity only, `--selection #4977ed`. Radii 4/8/12/16/24 px; "8px controls, 12 cards/popovers, 16 modals". Elevation: three recipes (`shadow-edge` inset 1px ring, `shadow-raised`, `shadow-float`); **dark mode drops all drop-shadows, ring is the whole treatment**. Motion: 0.15s bg/color/box-shadow only, "no scale, no spring, no glow". Focus ring = 2px ink, offset. Inter only. Icons: lucide-preact + Phosphor. README claims "Figma-inspired dark editor" but the CSS is light-first warm; the token discipline (everything via vars, no hex in components, Tailwind `@theme inline`) is the reusable part.

---
## 5. Auth, DB, storage, deploy
- **2.0**: no accounts needed for source build; Claude/Codex sign-in handled by the agent CLIs (`claude-connector-sign-in.ts`, `onboarding-ui`). State in local JSON files via atomic writes (`main/state`, `fs-atomic.ts`). electron-builder DMG/Windows (`scripts/cut-dmg.ts`), electron-updater, signing/notarization, fuses. Posthog telemetry opt-out `STUDIO_TELEMETRY=0`.
- **v1**: Supabase Auth (+ `getSupabaseUser(req)` in routes), Drizzle on Supabase Postgres, tRPC routers, Stripe (`packages/stripe`, usage/rate-limit tables), Resend email, Docker/compose, Vercel config, Freestyle for published hosting + custom domains, image-server package, Langfuse/Posthog.
- **OpenDesign**: Cloudflare D1/R2, no auth (platform-provided), OpenAPI/zod everywhere.

---
## 6. Port vs avoid; licensing

### Licensing (verified from files)
- Onlook (both branches): **Apache-2.0** (`LICENSE`/`LICENSE.md`). Code may be reused/modified/commercialized with: keep license + copyright notices, state changes, include NOTICE, no trademark use. **Not covered** (`ASSETS.md`): **Central Icons** (Iconists licence, not forkable; buy own or swap), Onlook name/logo/wordmark/DMG art/sounds. `NOTICE` lists third-party incl. Anthropic Agent SDK (proprietary commercial terms - not open source). Astryx (`@astryxdesign/core`, Meta) licence NOT verified here: check before depending. Design *token values* above are plain colours/numbers (gray ramp is also Tailwind-ish); re-deriving our own values is safest and avoids any look-alike claims.
- OpenDesign: **MIT** (Clawnify). Reusable freely with notice. `@clawnify/*` runtime deps are separate; don't depend on them.
- This report only paraphrases/quotes short snippets for study; copy code only with Apache/MIT attribution.

### Port in spirit
1. Typed **op log + pure reducer + inverse ops**, author-tagged (user/agent), shared by UI and AI tools -> undo works across both; atomic snapshot + append-only log persistence (2.0 `canvas/`). Our design canvas: `Op` union (create/move/resize/set-style/reorder/group/...), transactions for drags (v1 `HistoryManager`).
2. **Typed StudioEvent stream** with seq + replay (`text.delta`, `tool.start/update/end`, `permission.*`); UI is a projection. Pair with AI SDK UIMessage streaming on web (v1 route + `useChat`, `smoothStream`, `stepCountIs`, `experimental_repairToolCall`).
3. **Client-executed tools** (v1) so the AI mutates the live editor store (instant, undoable), with server-side tools for web/search/image-gen. Plus 2.0's inspection loop: `capture_frame/read_frame` so the AI can look at its own result; `frame_working`/`waiting_on` status badges on canvas objects; one-line-per-object turn summary.
4. Checkpoint per user message + restore (v1 git oids; for us: op-log revision id / doc snapshot).
5. Chips for context (selected elements/frames/files/images) -> model context as XML blocks (`wrapXml`), quote/"look at this" from canvas; inline element chat on double-click.
6. Mode routing by intent (ASK read-only / EDIT / CREATE / FIX) with cheap model for titles/summaries; prompt caching.
7. Question sheet where the agent always gives a recommended answer; held "pen" queue for mid-turn follow-ups.
8. Instructions as a dedicated directory of plain-string modules; tool descriptions are prompt engineering (long, explicit).
9. Design system recipe: near-black grounds + 0.5px #494949 hairlines, white accent, teal selection, Inter 13px, 4/8/12 radii, shadows only on floating layers, instant hover, translucent blurred menus, documented "register" of non-spec'd values, z-index layer tokens, `data-agent`-style large targets mode.
10. OpenDesign: stable `layerId`s, base+current optimistic save with per-layer 3-way merge (`canvas-merge.ts`), selection announcement for agents, template fields + `{{vars}}`, brand kit as portable JSON, 50-entry snapshot history is fine as an MVP fallback.
11. Source-of-truth-in-code mapping (v1 `data-oid` + penpal) is only relevant for the *website builder* module later.

### Avoid
- Onlook 2.0's BYO-CLI-agent + Electron + worktree architecture: wrong for a hosted multi-app suite.
- Fabric.js snapshot history for large docs (memory), Fabric canvas as a long-term engine for a Figma-class editor (consider Skia/CanvasKit or a custom scene graph; DOM/SVG for presentations).
- v1's CodeSandbox-iframe dependency for non-code docs; MobX store sprawl; `middle-out` OpenRouter transforms lock-in; Central Icons, Astryx (unverified licence), Onlook branding; OpenDesign's `@clawnify/*` runtime; unversioned Fabric JSON as the long-term doc format (define our own schema + `schemaVersion`).
- Onlook's very long inline comment style is discouraged by its own ANTIPATTERNS; fine to skip.

---
## 7. Web: product / architecture notes
- onlook.com (fetched): headline "The Developer Tool for Visual Engineers"; free local-first desktop editor for Mac and Windows (Linux waitlist per README), "the canvas is the app", always in sync with codebase, explore variations, system controls for tokens/components, steer AI with screenshots/moodboards, works with Claude and Codex, Next.js/React/Vite/Storybook/shadcn. Landing look: dark, monochrome, grayscale imagery, brutalist/luxury-minimal.
- Secondary sources (not authoritative): original architecture per README (v1) = code in web container -> served -> iframe preview -> index/instrument code so DOM elements map to source, edits patch JSX + HMR; 2.0 reviews (byteiota, brightcoding) describe local-first macOS app, mapping layer, no code sent to Onlook servers. No first-party architecture blog post found; the in-repo docs (`AGENTS.md`, `apps/studio/src/instructions/README.md`, `theme/REGISTER.md`) are the best documentation.
