# 10 - Docs, Sheets, Sites modules + unified workspace + cross-module AI

Date: 2026-12-05. Versions/licenses from `npm view` today. Items marked (UNVERIFIED) were not confirmed from a primary source; re-check before committing. Nothing was cloned or executed.

## 0. Decisions (TL;DR)

| Area | Pick | Fallback |
|---|---|---|
| Realtime/CRDT (all modules) | Yjs 13.6.33 (MIT) + Hocuspocus 4.9 (MIT) self-hosted | Loro 1.20 (MIT) for sheets/canvas later if Yjs perf hurts |
| Docs editor | Tiptap 3.35 core (MIT) on ProseMirror, own AI + comments + collab (all OSS parts) | Plate (MIT) if we want shadcn-style prebuilt UI |
| Docs DOCX | `docx` 9.16 (MIT) export, `mammoth` 1.13 (BSD-2) import, own PM<->docx mapper | Pandoc WASM / server worker for fidelity |
| Sheets grid + engine | Univer OSS (Apache-2.0, 1.6.2) core; own XLSX IO | Build on Glide Data Grid + IronCalc (WASM) if Univer Pro gating blocks |
| XLSX IO | SheetJS CE (Apache-2.0, install from cdn.sheetjs.com tarball) for read; ExcelJS 4.4 (MIT) for styled write | - |
| Charts | ECharts 6.1 (Apache-2.0) in sheets/docs/slides; Vega-Lite 6.5 (BSD-3) as the AI-facing spec optionally | Recharts only for app dashboards |
| Site builder v1 | Puck (`@puckeditor/core` 0.24.2, MIT) JSON blocks using our design system, static publish | Craft.js (MIT) |
| Site builder v2 | Code-backed: own Onlook-style (Apache-2.0 reference) + Vercel Sandbox / E2B / Daytona / Cloudflare Sandbox | WebContainers only if license obtained |
| Search | Postgres FTS (tsvector + pg_trgm) at MVP; Typesense 3.x / Meilisearch later | - |

Key licensing traps: HyperFormula 4.0.0 is GPLv3-or-commercial (`SEE LICENSE`), Handsontable 19 is non-commercial/commercial, Tiptap Pro extensions (AI, comments, collab cloud, DOCX conversion) are paid, Univer Pro features (pivot, charts, XLSX IO, collab) are under a commercial license with free-tier limits, WebContainer API needs a commercial license for for-profit production.

## 1. Docs

### 1.1 Candidate matrix (npm verified)

| Lib | Ver | License | Yjs collab | AI story | Notes / risks |
|---|---|---|---|---|---|
| Tiptap core | 3.35.1 | MIT | `@tiptap/extension-collaboration` MIT + Hocuspocus MIT | AI Toolkit/AI Generation/Comments/Conversion are Pro (paid; `@tiptap-pro/*` not on public npm - 404) | Best ecosystem, headless, ProseMirror escape hatch. Pro pricing reported $49/$149/$999/mo (third-party, UNVERIFIED); the free plan reportedly removed Jun 2025 |
| Lexical | 0.54.0 | MIT | `@lexical/yjs` | none built in | Fast, small, Meta; pre-1.0 API churn; tables/markdown/DOCX weaker; no schema-level model like PM |
| BlockNote | 0.57.0 | MPL-2.0 (core); XL packages (AI, multi-column, DOCX/PDF export) GPL-3/commercial (UNVERIFIED) | Yjs built in | `@blocknote/xl-ai` | Notion-like out of box; copyleft on XL is a trap; file-level MPL ok |
| Plate | platejs 53.5.8 | MIT | `@platejs/yjs` | AI plugin + shadcn UI kit (Slate-based) | Slate has weaker collab/IME track record than PM; very fast to ship a rich UI |
| Novel | 1.0.2 | Apache-2.0 | no | Tiptap + `ai` SDK completion demo | Demo-grade, thin |
| Milkdown | 7.23.1 | MIT | Yjs plugin | none | Markdown-first; not ideal for DOCX |
| ProseMirror direct | view 1.44.1 | MIT | y-prosemirror | DIY | Maximum control, most work; Tiptap is a thin layer over it anyway |
| Yoopta | 6.0.5 | MIT | Yjs | none | Small community |

### 1.2 Pick: Tiptap v3 core (MIT) + self-built "Pro" pieces

Rationale: ProseMirror schema is the only mature model for tracked changes/suggestions, comments anchored via marks/relative positions, tables, and DOCX mapping; Tiptap gives extension DX and React bindings; all collaboration plumbing we need (Yjs + Hocuspocus) is MIT. We skip Tiptap Cloud/Pro and implement:
- Comments: mark with threadId + Yjs RelativePosition anchors; thread data in Postgres (see 4).
- AI: our own agent tools operating on PM transactions (see 1.3).
- Version history: Yjs snapshots persisted periodically (see 3).
Risks: we own maintenance of AI/comment UX (~4-6 eng-weeks); Tiptap may move more into paid tiers (pin MIT versions; fork-ability is high since it is MIT over PM). If the team prefers speed over control, Plate is the escape hatch (MIT incl. AI plugin and Yjs).

### 1.3 AI writing patterns
1. Inline ghost completion: debounce -> `/api/ai/complete` streaming; render as PM decoration (widget), Tab accepts. Never write to doc until accepted (keeps CRDT clean).
2. Selection actions (improve, shorten, translate, continue): floating menu; stream into a decoration "preview", on Accept apply as one PM transaction (single undo step, one Yjs update). Diff view via `prosemirror-changeset`/`diff-match-patch`.
3. Slash `/ai` block generation: stream markdown -> incremental parse (e.g. markdown-it/remark -> PM nodes) appended in a "pending AI" node range; commit on finish. Throttle to ~10 doc updates/s.
4. Agent edits (tool-calling): tools `doc.read(range|outline)`, `doc.insert(afterBlockId, blocks)`, `doc.replace(blockId, blocks)`, `doc.comment(blockId, text)`, `doc.suggest(...)`. Every block gets a stable `id` attr (UniqueID extension) so edits are addressable and survive concurrent edits. Agent edits flow as a distinct Yjs client/origin ("agent:<runId>") so they can be attributed, undone as a unit, and shown as suggestions.
5. Use Vercel AI SDK `streamText` + `useChat` (already in the stack).

### 1.4 DOCX / PDF
- Export: `docx` 9.16 (MIT) from PM JSON via a visitor mapper (headings, lists, tables, images, links, comments are supported by docx). Run server-side (worker) for big docs. Tiptap Pro DOCX conversion is paid; skip.
- Import: `mammoth` 1.13 (BSD-2) docx -> semantic HTML -> `DOMParser` into PM schema. Lossy (no comments/tracked changes/complex layout); document that. High-fidelity alternative: LibreOffice headless / Pandoc in a container for conversion jobs.
- PDF: print-CSS via headless Chromium on a worker (Playwright) from the rendered doc, same pipeline used for slides/canvas.
- Markdown: PM <-> markdown (`prosemirror-markdown` / remark) for AI I/O and for the agent text interface.

### 1.5 Docs MVP vs later
MVP: Tiptap w/ headings, lists, tasks, tables, code, images, callouts, slash menu, floating toolbar, Yjs realtime + presence, comments (basic threads), AI selection actions + `/ai` + ghost completion, markdown/DOCX export, PDF export, DOCX import (mammoth), version history (snapshots).
Later: suggestions/tracked changes, page layout (pagination, headers/footers; Tiptap pages is Pro - we build or skip), equations, embeds of canvas/sheet/chart live blocks, DOCX comments round-trip, offline (y-indexeddb), templates, public share pages.

## 2. Sheets

### 2.1 Candidate matrix

| Lib | Ver | License | Role | Notes / risks |
|---|---|---|---|---|
| Univer | 1.6.2 | Apache-2.0 core | Full spreadsheet (canvas render, formulas, rich cells, plugin arch; Docs/Slides siblings) | Core OSS includes formula engine + basic sheet features. Pivot tables, charts, print, XLSX import/export, collab editing, live share are Pro under commercial license with free-tier limits (secondhand: import <=1MB, export <=10k cells, 1 pivot, 4 chart types - UNVERIFIED). Univer's own Yjs-less collab is Pro; we would wire our own op sync |
| FortuneSheet | 1.0.4 | MIT | Luckysheet successor React | Smaller, less performant, thinner formula engine (uses `@fortune-sheet/formula-parser`); viable but weaker |
| Luckysheet | 2.1.13 | MIT | legacy | Effectively abandoned (deprecated in favor of Univer/FortuneSheet). Skip |
| Glide Data Grid | 6.0.3 | MIT | Canvas grid (1M rows), no formulas | Excellent perf, we'd build everything else |
| RevoGrid | n/a on registry query | MIT core (Pro tier exists) | Grid | not verified; skip |
| AG Grid Community | 36.3.0 | MIT | Data grid | Not a spreadsheet; pivot/charts/Excel export are Enterprise (paid) |
| Handsontable | 19.0.0 | proprietary: free non-commercial, paid commercial | Spreadsheet-like | Not usable freely in product |
| HyperFormula | 4.0.0 | GPLv3 or commercial (`SEE LICENSE`) | Headless formula engine (~400 fns) | Do NOT embed without commercial license; copyleft on our app otherwise |
| IronCalc | `@ironcalc/wasm` 0.9.1 | MIT OR Apache-2.0 | Rust engine -> WASM, XLSX IO included, UI components | Young (0.x), function coverage growing; best-licensed engine; has own xlsx import/export in Rust |
| x-spreadsheet | 1.1.9 | MIT | legacy canvas sheet | Unmaintained; skip |
| Jspreadsheet CE | not queried | MIT w/ Pro | | skip |

### 2.2 Pick (decision tree)
Primary: **Univer OSS core** (Apache-2.0) for grid + formula + formatting + conditional format + data validation + filter/sort, because building a canvas spreadsheet UI is a multi-year effort and Univer is the only permissive full-featured option. Mitigate Pro gating:
- XLSX IO: own, via SheetJS CE read + ExcelJS write (or IronCalc WASM's XLSX), mapping to Univer's `IWorkbookData` snapshot. Univer's `IWorkbookData` JSON is the stored format.
- Charts: render with ECharts as floating objects we own (Univer free chart plugin is limited); store chart spec in our own `objects` list in the sheet doc.
- Realtime: Univer commands/mutations are serializable ops; sync via our server (OT-ish ordered mutation log with server sequencing) or map onto Yjs (Y.Map per sheet/rows) - spike required (see risks).
- Pivot: later, own implementation (aggregate via DuckDB-WASM) or buy Univer Pro if budget.
Risk-hedge plan B: Glide Data Grid (MIT) for rendering + IronCalc WASM for calc/XLSX. Higher build cost, full control, cleanest CRDT model (cell map). Run a 2-week spike comparing: 100k rows x 20 cols scroll FPS, 50k-formula recalculation, Yjs op throughput, bundle size (Univer is heavy, several MB; lazy-load the module).

SheetJS note: npm `xlsx` is stuck at 0.18.5 (Apache-2.0) with known advisories fixed in later builds distributed from cdn.sheetjs.com tarballs; vendor the tarball by URL + lockfile hash, parse in a Worker, and size-limit uploads.

### 2.3 Formulas, charts, AI analysis
- Formula engine: Univer's (`@univerjs/sheets-formula` Apache-2.0, 1.6.2); IronCalc as plan B. Avoid HyperFormula.
- Charts: ECharts 6 (canvas/SVG, huge chart set, Apache-2.0, exportable to PNG/SVG for slides/docs). Vega-Lite 6.5 is better as a declarative LLM-friendly spec; recommended: agent emits a small internal `ChartSpec` (type, ranges, encodings) that compiles to ECharts options. Recharts for app UI only.
- AI analysis, 3 tiers:
  1. Formula generation/explanation: LLM -> formula string with function allow-list + dry-run evaluate in engine; show diff before apply.
  2. Structured tools: `sheet.read_range`, `sheet.write_range`, `sheet.describe` (schema, stats, sample), `sheet.add_chart`, `sheet.sort/filter`, `sheet.query_sql` (run SQL on ranges via DuckDB-WASM client-side or server DuckDB) - covers 80% of analysis without code execution.
  3. Code interpreter: sandboxed Python (pandas) in E2B / Vercel Sandbox / Daytona / Cloudflare Sandbox; input range exported as Parquet/CSV, output as range + chart spec + image. Ephemeral, no network, time/memory capped.
- Guardrails: agent writes go through the same mutation API as users (undo-able, attributed), cell-count caps on reads sent to LLM (sample + stats).

### 2.4 Sheets MVP vs later
MVP: Univer grid, formulas (core set), formatting, freeze, sort/filter, multi-sheet tabs, realtime + presence, comments on cells, XLSX/CSV import+export, ECharts charts (bar/line/pie/scatter), AI: formula gen, `describe`, "chart this", clean/transform via SQL tool.
Later: pivot tables, conditional formatting UI polish, data validation dropdowns, named ranges, external data connectors (CSV URL, Postgres, Google Sheets import), Python code interpreter, macros/scripts (JS in sandbox), cross-sheet references to other workspace sheets, 1M-row mode (DuckDB-backed).

## 3. Realtime and storage (shared)

- Yjs + Hocuspocus (Node, MIT) behind our auth (JWT from session); one Y.Doc per document. Persist: updates appended to Postgres (`doc_updates`), compacted every N updates/minutes into `doc_snapshots` (Y.encodeStateAsUpdate), large blobs (images, xlsx originals) in S3/R2 with content-hash keys.
- Version history: named + automatic snapshots (e.g. every 10 min of activity) stored as Yjs state + a plain derived JSON/markdown for search; restore = new doc state applied as a new update (never rewrite history). Diff view per module (doc: block diff; sheet: cell diff).
- Presence/awareness via Yjs awareness (cursor, selection color), same across modules; the canvas module may keep its own sync (Loro is a candidate if tree/move semantics matter; keep the transport interface module-agnostic: `SyncProvider { connect(docId, type) }`).
- Offline: y-indexeddb; reconnect resume via state vectors.

## 4. Unified workspace model

### 4.1 Core tables (Postgres)
```
workspace(id, name, owner_id, plan)
member(workspace_id, user_id, role)              -- owner|admin|editor|commenter|viewer
node(                                            -- the file tree: folders AND documents
  id uuid pk, workspace_id, parent_id null,
  kind text,                                     -- folder|canvas|doc|sheet|site|deck|file(upload)
  title, icon, position (fractional index),
  created_by, created_at, updated_at, trashed_at,
  content_ref uuid null,                         -- -> module-specific table
  search_text tsvector, meta jsonb)
node_path(ancestor_id, descendant_id, depth)     -- closure table for subtree queries/permissions inheritance
permission(node_id, principal_type, principal_id, role)  -- user|group|workspace|link ; inherited down tree unless overridden
share_link(id, node_id, token_hash, role, expires_at, password_hash null)
star(user_id, node_id) ; recent(user_id, node_id, last_opened_at)
version(id, node_id, label null, kind auto|named, created_by, created_at, snapshot_ref, size)
comment_thread(id, node_id, anchor jsonb, status open|resolved, created_by)
comment(id, thread_id, author_id, body jsonb, created_at, edited_at)
asset(id, workspace_id, sha256, mime, size, storage_key)
template(id, module, scope public|workspace, title, preview_asset_id, content_ref, tags[])
link(src_node_id, dst_node_id, kind, meta)       -- embeds/refs (doc embeds chart from sheet; deck slide linked to sheet range)
activity(id, workspace_id, node_id, actor, type, at, payload)   -- audit + notifications
```
Rules: one `node` row per openable thing; module data in its own table keyed by `content_ref`; permissions resolved by walking `node_path` (cache effective role per user in Redis, invalidate on move/permission change). Soft delete to trash with 30-day purge. Move = update parent_id + rebuild closure rows.

### 4.2 Data model per document type

| Type | Live state | Persisted columns/blobs | Derived (not source of truth) |
|---|---|---|---|
| doc | Y.Doc: XmlFragment("content") PM schema, blocks with `id` attrs; comment marks `threadId` | `doc_content(id, ydoc_snapshot bytea, schema_version)` + updates log | markdown/plain text for search+AI, outline, word count, thumbnail |
| sheet | Univer `IWorkbookData` JSON (sheets, cellData sparse map, styles, merges, defined names) synced as ops or Y.Map; chart objects `{id, sheetId, anchor, spec}` | `sheet_content(id, snapshot jsonb/bytea, schema_version)` + ops log; large sheets chunked per 1000 rows (UNVERIFIED need) | per-sheet text dump (header + sampled cells) for FTS; column stats for AI |
| site (v1) | Puck data JSON `{root:{props}, content:[{type,props,id}], zones}` in Y.Map/JSON w/ block-level LWW; page tree: `site_page(site_id, path, title, data, seo)` ; theme tokens `site_theme(site_id, tokens jsonb)` | `site(id, domain, published_deployment_id)`, `site_deployment(id, site_id, manifest, assets_prefix, created_at)` | rendered static HTML in object storage |
| site (v2) | Git-like file tree of a real Next/Vite+Tailwind project (blob store + `site_file(site_id, path, blob_sha)`), plus `onlook`-style `data-oid -> file:line:col` map | sandbox snapshots id | build output |
| canvas (existing) | per existing module | | |
| deck (later; pptx) | slides[] of canvas-like scenes (reuses canvas engine) | | |

Shared embeds: a `link` row + inline node (`{type:"embed", nodeId, view:"chart:3"}`) so docs/slides can include live charts from sheets (read-through snapshot cached; click to open source).

### 4.3 Search
- MVP: Postgres FTS on `node.search_text` (title weight A, body weight B, per-type extractors run on snapshot compaction), `pg_trgm` for title fuzzy, filtered by permission via join on effective-access (security trimming is the hard part; do it in SQL, not post-filter). Add pgvector later for semantic search / AI retrieval (same table).
- Later: Typesense 3.3 (Apache-2.0, built-in vector + typo tolerance, low ops) or Meilisearch 0.63 (MIT). Index docs with `allowed_principals[]` array filter. Only move when FTS latency/relevance bites (>~1M nodes or need instant-as-you-type with typo tolerance).
- UI: Cmd+K palette across nodes + commands + AI "ask workspace".

### 4.4 Browser: recent/starred/templates
`recent` and `star` per user; templates gallery per module (`template.module`), "Start from template" clones content_ref into a new node; public templates curated by us, workspace templates by users.

## 5. Website / UI builder

### 5.1 How the others work
- Onlook (Apache-2.0): Next.js+Tailwind project runs in a sandbox (CodeSandbox containers originally), shown in an iframe; the build instruments JSX with ids (`data-oid`), a Babel/SWC-AST pass maps DOM element -> source location; visual edits become AST edits written back to files; AI edits files directly. Key IP: stable id injection + AST patching with codegen (preserving formatting).
- Lovable / Bolt / v0: LLM writes whole files (Vite/Next + shadcn) into a runtime; Bolt uses StackBlitz WebContainers in-browser (fast start, no server cost, Chromium-first, Node only, no native binaries); Lovable uses server-side builds; v0 uses Vercel infra. Preview via iframe + HMR.
- Runtimes (versions verified): `@webcontainer/api` 1.6.4 (MIT wrapper, but production for-profit use requires a paid commercial license from StackBlitz; pricing not public), `@codesandbox/sdk` 2.4.2 (MIT, microVMs, snapshots/fast resume, paid usage), `e2b` 2.67.1 (MIT SDK, Apache-2.0 infra self-hostable), `@daytonaio/sdk` 0.238 (Apache-2.0, AGPL-ish server? UNVERIFIED), `@vercel/sandbox` 5.2.0 (Apache-2.0, Firecracker microVMs, fits our Vercel hosting), `@cloudflare/sandbox` 1.0.3 (Apache-2.0, Containers on Workers, good for static/edge-adjacent).
- Builders: Puck `@puckeditor/core` 0.24.2 (MIT; the old `@measured/puck` 0.20.2 also MIT - use the new package name), Craft.js 0.2.12 (MIT, low maintenance), GrapesJS 0.23.9 (BSD-3, HTML/CSS-centric, not React), Builder.io SDK (Apache-2.0 SDK; SaaS CMS - skip, lock-in).

### 5.2 Staged recommendation
v1 - JSON block builder (Puck):
- Blocks = our design-system React components (Hero, Features, Pricing, CTA, FAQ, Nav, Footer, Gallery, Form, Rich text, Embed) with Puck field schemas; theme tokens (colors, type scale, radius) as CSS vars so site theming = our design tokens.
- Storage: `site_page.data` JSON; AI agent emits/edits Puck JSON (strictly validated with zod from the same field schemas -> robust, no code execution). Tools: `site.add_block`, `site.update_props`, `site.reorder`, `site.set_theme`, `site.generate_page(brief)`.
- Publish: render pages server-side to static HTML+CSS (React `renderToStaticMarkup`/Next static export with a shared renderer package) -> upload to R2/S3 -> served by Cloudflare Pages/Workers or Vercel with custom domains (CNAME + auto TLS); form handling via our API; per-deployment manifest for instant rollback.
- Realtime: block-level collab via Yjs (Y.Array of blocks with ids); Puck is not collab-aware, needs adapter (risk: moderate).
- Risk: Puck is pre-1.0 (0.x) and rebranded package; vendor-pin and keep our own thin editor-shell abstraction so Craft.js/own DnD (dnd-kit) can replace it.

v2 - code-backed builder:
- Sandboxed Next/Vite+Tailwind+our design system package; iframe preview with HMR; Onlook-style id injection (SWC plugin) and AST patching (ts-morph/recast) for visual edits; agent uses file tools (`fs.read/write/patch`, `shell.run`, `preview.screenshot`, `preview.console`); git-backed history; deploy to Vercel/Cloudflare.
- Runtime choice: Vercel Sandbox or E2B (server microVMs, no browser limits, snapshot/resume, per-second billing). Avoid WebContainers initially (licensing, Chromium-centric, no native deps); revisit for cheap instant preview of small projects if a license is negotiated.
- Import path: v1 JSON sites can be "ejected" to code (generate Next project from Puck JSON), giving a bridge.
- Risk: sandbox cost per active editor (idle-pause + snapshot), security (network egress policies, secrets), id-mapping fragility on arbitrary code (limit to supported patterns, fallback to AI edits).

### 5.3 Sites MVP vs later
MVP (v1): 12-15 blocks, theme tokens, multi-page, responsive preview, AI "generate page / rewrite section", image library, SEO fields, publish to `*.ourdomain` static, versioned deployments.
Later: custom domains, forms/CMS collections, animations, A/B, blog, code export, v2 code-backed mode, import from Figma/canvas module (canvas frame -> blocks).

## 6. Import/export summary (cross-module)
| Format | Docs | Sheets | Decks (later) | Canvas |
|---|---|---|---|---|
| DOCX | export `docx`, import `mammoth` | - | - | - |
| XLSX | - | read SheetJS CE / write ExcelJS (IronCalc as alt) | - | - |
| PPTX | - | - | export `pptxgenjs` 4.0.1 (MIT); import via LibreOffice/Python-pptx worker | export via deck mapper |
| PDF | Chromium print | Chromium print / table render | Chromium print | existing |
| MD/CSV/HTML | md, html | csv | - | svg/png |
Run conversion as queue jobs (BullMQ/Vercel Queues) in a worker container with LibreOffice for fidelity fallbacks; keep all conversions server-side and sandboxed (untrusted file parsers).

## 7. Cross-module AI
- One agent runtime (Vercel AI SDK `ToolLoopAgent`/streamText + MCP-style tool registry). Context = `{workspaceId, activeNodeId, selection, module}`.
- Tool packs registered per module, loaded lazily by context + explicit mention (`@node`): `workspace.*` (search, list, create_node, move, read_node_as_markdown/JSON, get_links), `doc.*`, `sheet.*`, `site.*`, `canvas.*` (existing), `deck.*`, `export.*` (docx/xlsx/pptx/pdf), `chart.*`.
- Every node type implements a common adapter interface: `toAgentView(node, opts)` (markdown/JSON, truncated, with block ids), `applyOps(node, ops, origin)` (transactional, attributed, undoable), `schema()` (zod for tool args). New module = implement adapter + tool pack.
- Skills = folders of instructions + (optional) scripts/templates loaded on demand (same pattern as Claude Agent Skills): `skills/doc-to-deck`, `skills/sheet-to-report`, `skills/brand-kit-apply`, `skills/site-from-brief`, `skills/clean-data`. Skill front-matter: name, description, required tool packs, module scope; the agent sees only names/descriptions until it loads one (progressive disclosure, saves tokens).
- Cross-module examples:
  - "Turn this doc into a deck": `doc.read` (outline + blocks) -> skill `doc-to-deck` plans slides (title, bullets, layout choice, image prompts) -> `workspace.create_node(kind=deck)` -> `deck.add_slide` x N using design system templates -> returns link; each slide stores `link(src=doc block id)` for "update from source".
  - "Chart this sheet into slide 3": `sheet.describe` + `sheet.read_range` -> `chart.create(spec)` (ChartSpec -> ECharts) -> `deck.insert_chart(slide=3, spec, source={sheetNode, range})` as a live-linked chart (refreshable) plus PNG fallback for PPTX export.
  - "Make a landing page from this doc": `doc.read` -> `site.generate_page` using block schemas.
- Safety/UX: plan -> preview -> apply for multi-node actions; all writes carry `origin: agent:<runId>` for one-click "undo whole run"; per-run permission check uses the invoking user's effective role (agent never exceeds user); cost/rate limits per workspace; full tool-call audit in `activity`.
- Retrieval: embeddings (pgvector) of node text chunks for "ask workspace"; chunk by block/sheet region; permission filter in query.

## 8. Build order / staffing sketch
1. Workspace core (node tree, permissions, search v0, Hocuspocus, assets, templates scaffold) - shared by all.
2. Docs MVP (Tiptap) - cheapest to ship, proves sync + AI patterns + export pipeline.
3. Sites v1 (Puck) - reuses design system, high demo value, little sync complexity.
4. Sheets MVP (Univer spike first, 2 weeks; decision gate Univer vs Glide+IronCalc).
5. Decks/PPTX (reuse canvas), cross-module skills.
6. Sites v2 (sandbox code builder).

## 9. Open items to verify before commit
- Univer free-tier limits and whether a viable collab path exists without Pro (read their license/pricing page; spike op->Yjs mapping).
- Tiptap current official pricing and whether any Pro extension (comments, AI toolkit) is relevant after we ship own.
- BlockNote XL license (GPL-3 vs commercial) if considered.
- Daytona server license (SDK is Apache-2.0; platform license unverified).
- WebContainer commercial license quote, if instant in-browser preview is wanted.
- SheetJS tarball install/audit status (npm registry copy 0.18.5 is stale).
- IronCalc function coverage vs our target (needs a compat test with a corpus of real xlsx files).
