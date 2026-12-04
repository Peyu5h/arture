# 08 - Canvas engine, document model, history, sync (research, 2026-12)

Method: versions/licenses via `npm view` (2026-12-05); tldraw/Polotno/Fabric terms from their sites. Everything else is architecture knowledge from training; items marked (UNVERIFIED) should be spiked before committing.

## 1. Verified versions and licenses

| Pkg | Version | License |
|---|---|---|
| fabric | 7.4.0 | MIT |
| konva / react-konva | 10.13.0 / 19.3.2 | MIT |
| pixi.js | 8.23.0 | MIT |
| tldraw / @tldraw/editor | 5.7.0 | custom (LICENSE.md), key required in prod |
| @excalidraw/excalidraw | 0.18.1 | MIT |
| polotno | 4.25.0 | commercial |
| canvaskit-wasm | 0.42.0 | BSD-3 |
| yjs / y-indexeddb | 13.6.33 / 9.0.12 | MIT |
| loro-crdt | 1.20.0 | MIT |
| @automerge/automerge | 3.5.0 | MIT |
| y-partyserver | 2.2.0 | ISC |
| @hocuspocus/server | 4.9.0 | MIT |
| @y-sweet/sdk | 0.9.1 | MIT |
| @liveblocks/client | 3.25.2 | Apache-2.0 (hosted service paid) |
| jazz-tools | 2.0.0-beta.7 | MIT (beta) |
| @rocicorp/zero | 1.12.0 | Apache-2.0 |
| @instantdb/core / convex | 1.0.67 / 1.51.1 | Apache-2.0 |
| @triplit/client | 1.0.50 | AGPL-3.0 (avoid) |
| @electric-sql/pglite | 0.6.1 | Apache-2.0 |
| zustand / valtio / @legendapp/state / @preact/signals-core | 5.1.0 / 2.3.2 / 2.1.15 / 1.14.5 | MIT |
| immer / rbush / fractional-indexing | 11.2.14 / 4.0.1 / 4.0.0 | MIT / MIT / CC0 |
| pdf-lib / jspdf / pptxgenjs | 1.17.1 / 4.2.1 / 4.0.1 | MIT |
| @resvg/resvg-js | 2.6.2 | MPL-2.0 (ok as a dependency, do not modify) |
| skia-canvas | 4.0.2 | MIT |
| @chenglou/pretext | 1.0.0 | MIT (JS text measurement/layout without DOM reflow) |
| harfbuzzjs | 1.6.4 | MIT |
| lexical / @tiptap/core | 0.54.0 / 3.35.1 | MIT |
| @rive-app/canvas | 2.57.1 | MIT |

## 2. Rendering engines

- **Fabric 7.4** (TS rewrite landed in v6; v7 breaking: default origin now center/center, text positioning fix, Node>=20, Rolldown build). Still an object-oriented mutable canvas that owns state, with JSON serialization as its persistence story - exactly the model we are leaving. Perf: per-object cache canvases, whole-canvas redraw on change, no dirty rects; ok to ~1-2k objects. Text: `Textbox` has wrapping, but rich text is per-character style maps, no real shaping/bidi, weak autosize. Verdict: migrating 5.5 -> 7 fixes little; the problems are architectural (snapshot undo, canvas-as-state).
- **Konva 10 / react-konva**: scene graph, layers (each layer = a canvas, redraw only dirty layers), hit-graph canvas. Mature, MIT. Text is the weak point (`Konva.Text` single style; rich text needs custom Shape). react-konva reconciles every prop change through React - use vanilla Konva driven by the store instead. Good fallback.
- **PixiJS 8.23** (WebGL2/WebGPU, MIT): best raw throughput for many sprites; made for games. Weak at vector text fidelity (bitmap/SDF text), no built-in hit-test-by-geometry editing UX, export to SVG/PDF impossible from GPU scene. Pick only for video-timeline/preview surfaces, not for the design canvas.
- **tldraw 5.7**: excellent signals-based store (`@tldraw/store`), sync SDK, great UX, but: dev use only; production needs a key. Terms (tldraw.dev/community/license): 100-day free trial (one per commercial unit), free Hobby license for non-commercial with mandatory "made with tldraw" watermark, Commercial = request form + sales quote (prices not published; startup pricing "may be available"). Whiteboard-oriented (shapes, no real text typesetting, no PPTX). Not a fit for a commercial Canva-like product; steal ideas (records, signals, undo "marks").
- **Excalidraw 0.18**: MIT, hand-drawn whiteboard, React-state heavy, SVG/PNG export. Not a design tool; no rich text.
- **Polotno 4.25** (commercial; quote-based, "low hundreds to 20-30k+" per their pricing page; self-hosted, optional source license): the closest to a turnkey Canva-clone (Konva-based, MobX store, JSON, PDF/PPTX-ish export). Buys speed, costs lock-in and customisation (AI op stream, own doc model, future video/site builder). Consider only as a time-boxed fallback.
- **CanvasKit (Skia WASM) 0.42**: real text shaping (HarfBuzz, ICU, bidi), `Paragraph` API with rich runs, paths, blend modes, PDF (`SkPDF` not in default build), SVG parity. Cost: ~2-7 MB wasm (builds vary; paragraph/ICU adds weight), JS<->WASM marshalling, GPU context loss handling, a11y/IME overlay still DOM. This is Figma's lineage (Figma: C++ -> WASM, WebGL, now WebGPU; own tiled renderer; multiplayer = server-authoritative property-level LWW, not OT/CRDT - see "How Figma's multiplayer technology works"). Best fidelity/export parity; highest build effort.
- **Penpot** (SVG-DOM historically, Rust/Skia WASM renderer in progress), **Graphite** (Rust, node-graph, GPU via wgpu/Vello): reference reading only. **Rive**: runtime for animated vector assets; embed as an `animation` node type later, not an editor.

### Text (critical)
Needs: rich runs (font, size, weight, color, spacing), wrapping, auto-height/auto-width/fixed, vertical metrics, bidi/Indic/emoji, font loading, IME, caret/selection.
- Canvas2D `measureText` + `Intl.Segmenter` gives LTR-good layout, no ligatures control, limited bidi (browser does shaping in `fillText`, so output is correct but your line-breaking is approximate). Pretext (1.0.0) provides DOM-free measurement/line breaking built on this; (UNVERIFIED quality on rich runs) - spike.
- Editing: overlay a ProseMirror/Tiptap (3.35) or Lexical editor positioned over the node while editing; commit to the doc as run array on blur/transaction end. Canvas renders non-editing text. Do not try to implement caret/IME on canvas.
- Exact render parity (export, server render): same layout code must run in browser and server; with Canvas2D that means `@napi-rs/canvas`/skia-canvas on the server (same Skia shaping, bundled fonts). CanvasKit paragraph in browser would make parity perfect later.

## 3. Document model

Principles: flat normalized map, ids stable (nanoid), `parentId` + fractional `index` string for order, plain JSON-serializable props only (no class instances), geometry in parent-local coordinates, units in px at 1x.

- Mutable vs immutable: authoritative doc in a CRDT (Yjs) is inherently mutable; expose to the UI an immutable-by-convention read model (`Map<id, Readonly<Node>>`, structural sharing: only changed nodes get a new object). Renderer reads read model; never mutates it.
- Ephemeral UI state (selection, hover, active tool, drag preview, viewport, editing-text-id, snap guides, remote cursors) lives in a separate `ui` store, never in the doc, never in undo history, not persisted (viewport optionally per-user localStorage).
- Drag previews: during drag, write transform into a `preview: Map<id, Partial<Node>>` overlay in the ui store; renderer composes `base + preview`. On pointer-up, commit ONE transaction. This gives 120fps drag (no CRDT/IDB work per move) and exactly-one-undo.
- Avoid React re-render on pointermove: renderer + interaction controller are plain TS classes subscribing to the stores directly (`store.subscribe` / signals `effect`). React only renders chrome (panels, layer list), subscribing via `useSyncExternalStore` with narrow selectors (e.g. `useNode(id, selector)`); canvas pointer events go to the controller, not React handlers. Property panel reads selection and node via selectors; throttle to rAF while dragging.
- State lib: **zustand 5 (vanilla `createStore` + `subscribeWithSelector`) for ui store** and a tiny hand-rolled node store (Map + per-id listeners) for the doc read model. `@preact/signals-core` is a good alternative for per-node granularity (computed layout, bounds). Legend State/valtio proxies add magic around mutation tracking that fights CRDT-authoritative data; skip.
- Fractional indexing: `fractional-indexing` (CC0) `generateKeyBetween(a,b)`; concurrent inserts at same slot can collide -> tie-break by (index, id) sort; periodically rebalance only on a single authority (server job) or never (strings stay short enough in practice).

## 4. Undo/redo

Requirements: drag = one entry, AI batch = one entry, selection restored, local-only in multiplayer (never undo other peers).
Options:
- Snapshots (current): O(doc) memory/time, breaks with async autosave. Reject.
- Immer patches/inversePatches: simple, good for a single-user store; awkward once the CRDT is the source of truth (patches must be re-expressed as CRDT ops, and inverse patches go stale after remote changes).
- **Y.UndoManager** (yjs): records the Yjs deltas of transactions whose `origin` is in `trackedOrigins`; `captureTimeout: 0` + explicit `stopCapturing()` gives manual grouping; `undo()` is a *new* CRDT op restoring previous values, safe in multiplayer; `stack-item-added/popped` events carry `meta` Map for selection. Known quirks: deleted-then-undone nodes get new Item identities (fine for flat Y.Map-of-Y.Map with stable ids stored as keys); undo of a Y.Map key set restores the previous value of that key, even if a remote peer changed it since (per-key LWW semantics - acceptable and what Figma does).
- Loro `UndoManager`: similar, with `mergeInterval`, `onPush/onPop` callbacks to save/restore cursors. Fine alternative.
Design:
```ts
const um = new Y.UndoManager(yNodes, { trackedOrigins: new Set(['local','ai:tx']), captureTimeout: 0 });
function transact(label: string, fn: () => void, origin: 'local'|'ai:tx' = 'local') {
  ydoc.transact(fn, origin);   // one Yjs transaction = one undo item (captureTimeout 0)
  um.stopCapturing();
}
um.on('stack-item-added', e => e.stackItem.meta.set('sel', ui.getState().selection));
um.on('stack-item-popped', e => ui.setSelection(e.stackItem.meta.get('sel') ?? []));
```
- Drag/resize/rotate/text-edit/slider scrubbing: begin = nothing written; end = one `transact`. Continuous typing in text: merge by time (stopCapturing on 1s idle or caret jump).
- AI: the agent's streamed ops are applied live to the doc for visual feedback with origin `ai:stream`, *untracked*; when the run completes, nothing else is needed IF you want undo of the whole run: instead track it - use a dedicated approach: apply ops live with origin `ai:tx` and do NOT call `stopCapturing()` between ops (captureTimeout huge during the run), call it at run end. A user edit made during the run would merge into it; so lock editing of touched nodes or set origin `ai` + a separate UndoManager. Simplest robust: second UndoManager is unnecessary; use "AI run = open capture window; user edits during run are blocked on affected ids".
- Undo must not undo a node that was deleted remotely: Yjs handles (no-op). Selection restore: filter ids that no longer exist.

## 5. Sync and persistence

Compare:
- **Yjs 13.6**: most mature, fastest steady-state for text/maps, huge ecosystem (y-indexeddb, y-prosemirror, Hocuspocus, PartyServer, Y-Sweet, Liveblocks Yjs, Tiptap Cloud). Gotchas: no tree-move op, GC tombstones, doc size grows with history unless `gc` stays on (default on; incompatible with snapshots/time-travel unless `gc:false`), binary v1/v2 update encoding (v2 smaller).
- **Loro 1.20**: Rust/WASM, movable tree and movable list CRDTs with fractional-index built-in, rich text (Peritext-like), version-controlled history (time travel, shallow snapshots), fast import. Younger ecosystem (no PartyServer/Hocuspocus equivalents; you write ~100 lines of relay), still pre-"boring". Tempting for the tree-move semantic.
- **Automerge 3.5**: good history/branching, 3.0 fixed memory (~10x less) ; slower startup/merge than Yjs for large docs; larger wasm. Skip.
- **Server-authoritative sync engines** (Zero 1.12, ElectricSQL, InstantDB, Convex, Triplit, Jazz 2 beta): great for app data (projects, assets, comments, billing); poor fit for a high-frequency, per-property document edit stream unless you accept per-row LWW and chatty mutations. Use one for *metadata* only if wanted (Postgres + Drizzle is enough now).
- **Backends for Yjs**: `y-partyserver` 2.2 on Cloudflare Durable Objects (one DO per doc, hibernation, SQLite storage in DO, WebSocket fan-out; cheap, edge); Hocuspocus 4.9 (Node, extensions: Redis/Postgres, auth hooks; needs a long-running host); Y-Sweet 0.9 (Rust, S3/R2 persisted, from Jamsocket); Liveblocks (hosted, paid, comments/presence included).

### Recommendation (solo now, multiplayer later, AI as a peer)
1. **Yjs from day one**, even single-user: doc = `Y.Doc` with `nodes: Y.Map<id, Y.Map>` (flat), `pages: Y.Array/Map`, `meta`. Props that are atomic (color, x, y) are plain values in the node Y.Map; rich text content is a `Y.XmlFragment` or a plain run array (start plain JSON run array, LWW per node - collaborative text editing is a later upgrade).
2. **Local-first persistence**: `y-indexeddb` (or custom IDB with `Y.encodeStateAsUpdate` + incremental updates log; compact when log > N updates or > 1 MB). Write on every transaction (batched ~50ms, `requestIdleCallback` fallback) - IDB is the durability layer, server is replication. Use `navigator.storage.persist()`. OPFS later for big assets (images/fonts blobs by content hash).
3. **Server**: Cloudflare Durable Object per doc via `y-partyserver` (also works when only one client is connected: the DO is the "cloud autosave"). DO persists updates in its SQLite; alarm compacts to a single snapshot, and writes snapshot (`Y.encodeStateAsUpdateV2`) to R2 every N minutes + on last-disconnect; Postgres holds metadata (`doc_id, owner, title, r2_key, state_vector_hash, updated_at, thumbnail_key`). Alternative if not on Cloudflare: Hocuspocus + Postgres `bytea`/R2.
4. **Autosave protocol**: UI shows state from three flags - `localDurable` (IDB acked), `serverAcked` (provider `synced` / ack), `pendingUpdates`. Never block editing. `beforeunload`/`visibilitychange` flush; retry with backoff; on reconnect Yjs sync step 1/2 merges - no data loss by construction. Server also keeps previous snapshots (daily/versioned) for restore.
5. **Assets**: uploaded to R2 via presigned URLs by content hash; the doc stores `assetId`/`src` only (never base64). Offline: queue uploads in IDB.
6. **AI agent as peer**: agent runs server-side (or client-side), emits typed ops (section 7). A single `applyOps(ops, {origin:'ai:<runId>'})` function validates (Zod), resolves, and writes to the same Y.Doc. In multiplayer, the server-side agent connects as a Y.Doc peer (DO has the doc in memory) and its updates stream to all clients; locally you apply ops streamed over SSE/WebSocket. Streaming ops from the LLM: parse NDJSON/partial tool-call arguments with an incremental JSON parser; apply each complete op on arrival in micro-batches per frame.
7. Schema versioning: `meta.schemaVersion`; migrations run on load, as a transaction with origin 'migration' (untracked), idempotent; old clients refuse to open newer major versions.

## 6. Performance techniques

- Renderer loop: single rAF, `dirty` flag set by store subscriptions; no continuous redraw when idle. Separate canvases: (a) content, (b) overlay (selection handles, guides, cursors - redrawn cheaply), (c) optional static background cache while dragging a few nodes (bake non-selected content into a bitmap at drag start; blit + draw dragged nodes: standard trick).
- Dirty rects: track union of old+new AABBs of changed nodes; clip and redraw intersecting nodes (via rbush query). Worth it for slide/poster size docs only when >500 nodes; start with whole-viewport redraw plus per-node bitmap caches for expensive nodes (text, shadows, blurred, groups with filters), invalidated by prop hash.
- Hit testing: rbush 4 of world AABBs (bulk load, `update` on change); then precise test (inverse-transform point into node space; rect/ellipse math; path via `Path2D` + `isPointInPath`/`isPointInStroke` on an offscreen context; text by bounds). Marquee = rbush search. Z-order resolved by sorted index.
- Viewport culling: only draw nodes whose AABB intersects viewport; for zoomed-out thumbnails use cached low-res bitmaps of frames (mip levels).
- Images: `createImageBitmap(blob, {resizeWidth, resizeHeight, resizeQuality:'high'})` off-thread, keep a mip-pyramid LRU keyed by (asset, size bucket), draw the proxy while zooming, swap to full-res when idle; `decode()` for `<img>`. Never keep full-resolution originals for tiny display.
- Workers: OffscreenCanvas in a worker for thumbnails, export, and (later) the whole render loop (main thread then only does events; messages = store diffs). Chrome/Safari/Firefox all support OffscreenCanvas 2D in workers; text font loading in workers via `FontFace` + `self.fonts` works. Start with main-thread render, keep renderer free of DOM dependencies so it can move.
- Fonts: `FontFace` API; load only needed families/weights (from doc font list) before first render/layout; `document.fonts.ready` is not enough for lazily used faces - await `font.load(text)` per used face; layout is invalidated on font-load events (relayout text nodes + dirty). Subset/woff2 on CDN, self-host (no Google runtime requests). Store `fontFamily` + `fontWeight` + `fontStyle`, and a font manifest in the doc.
- Layout cache: text layout memoized by (runs hash, width, fontsReady version).
- Budget: 8 ms frame budget @120Hz; do JSON/Zod validation and CRDT writes off the pointermove path; coalesce pointer events with `getCoalescedEvents()` only for freehand drawing; set `desynchronized:true` context hint for pen latency (UNVERIFIED benefit).
- Memory: no per-frame allocations in the render path (reuse matrices, arrays); `ctx.save/restore` minimal; pre-resolve `Path2D`.
- Large docs: pages lazily instantiate renderers; only active page's nodes in rbush.

## 7. Export

- PNG/JPG: render the frame at `pixelRatio` (1-4x; cap canvas area ~ 16k x 16k / 268M pixels, Safari less ~16.7M pixels on iOS: tile and stitch if exceeded) via OffscreenCanvas/`convertToBlob`. Server-side for large/batch: skia-canvas 4 or @napi-rs/canvas with bundled fonts for parity.
- SVG: write a dedicated `toSVG(doc)` serializer (rect/ellipse/path/text with `<text><tspan>`/ or text-to-outlines via opentype.js/harfbuzzjs for fidelity, image href, clipPath for frames, filter for shadows/blur). Text as outlines makes SVG/PDF font-independent but non-editable; offer both. Single source: the scene -> intermediate "display list" consumed by Canvas2D renderer, SVG writer and PDF writer - this guarantees parity better than three independent walkers.
- PDF: vector via `jspdf` 4.2 + `svg2pdf.js` (SVG -> PDF, browser/Node w/ jsdom) or directly with `pdf-lib` 1.17 (low-level: paths, embedded fonts via fontkit, images, multipage, no blend modes/filters; unmaintained-ish, last release 2021) writing from the display list. Server: Skia PDF backend (skia-canvas `canvas.toBuffer('pdf')` supports vector PDF + multipage) or headless Chromium `page.pdf()` over an HTML/SVG render (heaviest, best CSS fidelity). Recommend: skia-canvas server-side PDF (vector, fonts embedded) with jspdf+svg2pdf as a client fallback.
- PPTX: `pptxgenjs` 4.0 - map nodes to native objects (text boxes with runs, shapes, images, tables, charts); unsupported effects fall back to rasterized PNG of the node. Coordinates px -> inches (px/96); only axis-aligned + rotation. Expect lossy; call it "editable export".
- Resvg (MPL-2.0) for SVG->PNG rasterization on the server for thumbnails if SVG is the canonical export path.
- Video (future): WebCodecs + mediabunny/Remotion/HyperFrames-style frame-by-frame render of the same display list.

## 8. Final recommendation

**Engine**: own thin scene-graph renderer on Canvas2D (OffscreenCanvas-ready; ~3-5k LOC: transforms, caches, rbush, selection overlay, text layout module) + DOM editor overlay for text editing. Rationale: document model ownership (AI ops, CRDT, future video/site), text/export parity, no third-party mutable state, native-feeling perf is determined by our store/render discipline, not by a library. **Fallback A**: vanilla Konva 10 (not react-konva) as a renderer driven by the same store with custom Shape for rich text (cuts ~2 weeks of renderer work; accept single-class overhead). **Fallback B**: Polotno (commercial) if time-to-market beats flexibility. **Upgrade path**: swap render backend to CanvasKit/WebGPU behind the same `Renderer` interface when text-shaping/effects demand it. Do not use Fabric (state ownership), Pixi (design-text), tldraw (license/whiteboard).

### 8.1 Document schema (TypeScript)
```ts
type Id = string;               // nanoid(12)
type Frac = string;             // fractional index
interface Doc { schemaVersion: 1; id: Id; title: string; kind: 'design'|'deck'|'video'|'site';
  pages: Id[];                  // ordered page ids (or Frac-indexed)
  nodes: Record<Id, Node>;      // flat; includes page + frame nodes
  assets: Record<Id, Asset>; fonts: FontRef[]; meta: Record<string, unknown>; }
interface Page extends Base<'page'> { size?: {w:number;h:number}; background: Paint; }
interface Base<T extends string> { id: Id; type: T; parentId: Id|null; index: Frac;
  name?: string; x: number; y: number; w: number; h: number; rotation: number; // deg, around center, parent space
  opacity: number; visible: boolean; locked: boolean; blend?: BlendMode;
  effects?: Effect[]; constraints?: { h: 'start'|'end'|'center'|'stretch'|'scale'; v: ... };
  link?: string; role?: string /* ai semantic tag e.g. 'title' */; data?: Record<string, JSON>; }
type Paint = { t:'solid'; color: string /*#rrggbbaa*/ } | { t:'linear'|'radial'; stops:{o:number;c:string}[]; angle?:number }
           | { t:'image'; asset: Id; fit:'fill'|'fit'|'crop'|'tile'; crop?: Rect };
interface Stroke { paint: Paint; width: number; align:'inside'|'center'|'outside'; dash?: number[]; cap?: string; join?: string }
type Effect = {t:'shadow'; x:number;y:number;blur:number;spread?:number;color:string} | {t:'blur';r:number} | {t:'bgblur';r:number};
interface Frame extends Base<'frame'> { fills: Paint[]; strokes: Stroke[]; radius: number|[number,number,number,number];
  clip: boolean; layout?: { mode:'none'|'h'|'v'|'grid'; gap:number; pad:[number,number,number,number]; align?:string }; }
interface Rect extends Base<'rect'> { fills: Paint[]; strokes: Stroke[]; radius: number|[number,number,number,number]; }
interface Ellipse extends Base<'ellipse'> { fills: Paint[]; strokes: Stroke[]; arc?: {start:number;end:number;inner:number}; }
interface Line extends Base<'line'> { strokes: Stroke[]; startCap?: string; endCap?: string; } // h=0, length=w
interface PathNode extends Base<'path'> { d: string /* SVG path in local box */; fillRule: 'nonzero'|'evenodd'; fills: Paint[]; strokes: Stroke[]; }
interface TextNode extends Base<'text'> { runs: TextRun[]; paragraphs?: ParaStyle[]; autoSize:'fixed'|'width'|'height';
  align:'left'|'center'|'right'|'justify'; valign:'top'|'middle'|'bottom'; lineHeight:number; letterSpacing:number; fills?: Paint[]; }
interface TextRun { text: string; font: string; weight: number; italic?: boolean; size: number; color: string;
  underline?: boolean; strike?: boolean; spacing?: number; link?: string; caps?: boolean }
interface ImageNode extends Base<'image'> { asset: Id; crop?: Rect; fit:'fill'|'fit'|'crop'; radius?: number; filters?: {brightness?:number;contrast?:number;saturate?:number;blur?:number}; mask?: Id }
interface Group extends Base<'group'> {}           // children via parentId; w/h derived from children
interface SvgNode extends Base<'svg'> { asset?: Id; markup?: string; recolor?: Record<string,string> }
interface ChartNode extends Base<'chart'> { kind:'bar'|'line'|'pie'|'area'|'scatter'; data:{labels:string[];series:{name:string;values:number[];color?:string}[]}; options?: Record<string,JSON> }
interface TableNode extends Base<'table'> { cols:number[]; rows:number[]; cells: Record<string /*r:c*/, {runs:TextRun[]; fill?:Paint; colspan?:number; rowspan?:number}>; style?: Record<string,JSON> }
interface VideoClip extends Base<'video'> { asset: Id; in: number; out: number; start: number; volume: number } // placeholder for timeline
type Node = Page|Frame|Rect|Ellipse|Line|PathNode|TextNode|ImageNode|Group|SvgNode|ChartNode|TableNode|VideoClip;
interface Asset { id: Id; kind:'image'|'svg'|'font'|'video'|'audio'; hash: string; url: string; w?:number; h?:number; mime: string }
```
Notes: children lists are *derived* (index of `parentId` -> ordered children), not stored arrays (no CRDT array reorder conflicts). In Yjs each node is a `Y.Map` of flat props; arrays/objects like `fills` are stored as single JSON values (LWW per prop) - fine up to editing granularity; `runs` could become Y.Text later.

### 8.2 AI op format
```ts
type Op =
 | { op:'create'; id: Id; type: Node['type']; parentId: Id; index?: Frac|'first'|'last'|{after:Id}|{before:Id}; props: Partial<Node> }
 | { op:'update'; id: Id; props: Partial<Node> }               // shallow merge; null deletes optional key
 | { op:'delete'; id: Id }                                      // cascades to descendants
 | { op:'move'; id: Id; parentId: Id; index?: ...; props?: {x?:number;y?:number} } // reparent, rejects cycles
 | { op:'reorder'; id: Id; to: 'front'|'back'|'forward'|'backward'|{after:Id}|{before:Id} }
 | { op:'text'; id: Id; runs: TextRun[] } | { op:'batch'; label: string; ops: Op[] };
interface OpEnvelope { runId: string; seq: number; label: string; ops: Op[]; baseVersion?: string }
```
Rules: ids chosen by the LLM must be client-generated-safe (`tmp_*` aliases mapped to nanoids by `applyOps`, so later ops in the stream can reference new nodes); Zod-validated per variant; invalid op -> reported back to the model as a tool error, others still applied (partial) or whole batch rejected (configurable); applied in one Yjs transaction per micro-batch; `label` becomes the history entry name ("AI: restyle title"). Inverse is free (Y.UndoManager), no inverse op authoring. Give the model a compact doc outline (id, type, role, bbox, text snippet) not the full JSON.

### 8.3 Store architecture
```
 Y.Doc (authoritative) --observeDeep--> DocStore (Map<id,Node> immutable-per-node, children index, rbush, version counter)
      ^ transact(origin)                      |  subscribe(id|selector)
 Commands/applyOps  <---- Tools(controller) --+--> Renderer (rAF, dirty rects) ; React chrome via useSyncExternalStore
                              ^ pointer events        ^ composes DocStore + UiStore.preview
 UiStore (zustand vanilla): selection, hover, tool, viewport, editing, preview overlays, guides, presence
 Persistence: y-indexeddb + provider (y-partyserver) ; Awareness for cursors/selection (ephemeral)
```
Only `commands.ts` may write the Y.Doc (single choke point: validation, constraints like min size, group bounds recompute, undo labels). Layout of auto-size text/auto-layout frames is *derived* in a layout pass and, where needed, written back once per transaction (`h` for autoHeight text) by the committing client only (avoid every peer writing).

### 8.4 Undo design
Y.UndoManager over `nodes`, `trackedOrigins={'local','ai:<runId>'}`, `captureTimeout:0`, explicit grouping via `transact`; selection snapshot in stackItem.meta; undo of AI run = one step (open capture window, block conflicting user edits during run); undo stack kept in memory per session (persisting across reload optional: not recommended; version history from server snapshots instead). Redo cleared on new local change (Yjs default).

### 8.5 Persistence/sync design
See section 5: IDB log -> DO (y-partyserver) -> SQLite compaction -> R2 snapshot, Postgres metadata, content-addressed assets in R2. Offline = just IDB; reconnect = Yjs sync. Export of `Y.encodeStateAsUpdateV2` is the canonical backup; also write a JSON snapshot (`doc.toJSON()`) alongside as a debuggable, migration-friendly escape hatch.

## 9. Migration from Fabric JSON
Write `fabricToDoc()` (objects -> nodes; Fabric 5 default origin left/top, angle in deg, `scaleX/scaleY` baked into w/h, `fabric.Textbox` styles per char -> runs run-length-encoded); keep original JSON in `meta.legacy` until verified; migrate lazily on first open, writing new Y.Doc, flagging the project `schemaVersion`.

## 10. Known pitfalls
1. Putting drag deltas into the CRDT per pointermove (bloat, undo spam, network storm) - use preview overlay, commit on pointer-up.
2. Storing derived data (bounds, children arrays, group size) in the CRDT - causes conflicts; derive.
3. Y.Array for z-order / children: concurrent reorders duplicate/lose items - use fractional index property.
4. Reparent (move) in Yjs is just a property set: validate cycles locally; on remote merge, run a repair pass (if cycle detected, reparent the lowest-id offender to page root).
5. `gc:true` loses ability to diff history/snapshot; keep server snapshots for versions instead.
6. Origin mismatches: if `trackedOrigins` excludes remote origins, good; but any local write without the tracked origin is silently non-undoable - funnel all writes through `transact()`.
7. Undo while IME/text editor focused: route Cmd-Z to editor when editing, to doc otherwise.
8. Font race: layout before font loads gives wrong autosize and saved wrong `h`; block commit of auto-size results until fonts ready.
9. Canvas size limits (iOS ~16.7M px/ 4096^2 in older Safari), `devicePixelRatio` changes when moving between monitors/zoom; resize observers must re-scale backing store; cap at 2-3x.
10. Base64 images in doc (bloats updates, slows IDB); always assets by hash.
11. IDB eviction/Safari 7-day ITP purge on non-installed sites: request persistence, keep server sync as primary durability, warn on unsynced state.
12. Multi-tab: two tabs writing the same IDB doc - fine with Yjs (BroadcastChannel sync via provider `y-indexeddb` + `BroadcastChannel`), but undo stacks are per-tab.
13. AI ops racing with user edits: use per-run capture windows, lock touched nodes, or apply as plain LWW updates and accept user override; never apply ops against stale outlines without id existence checks.
14. React StrictMode double-mount creating two renderers/providers: construct engine outside React, dispose idempotently.
15. Fractional index string growth with repeated inserts at one spot: add periodic server-side rebalance (single authority) if length > 50.
16. PPTX fidelity: no per-run letter-spacing/blend/filter; document it and offer PNG fallback per node.
17. Licensing: tldraw production key; Triplit AGPL; resvg MPL (do not fork); check font licenses for embedding in PDF/SVG.
18. Version claims about Loro/Zero/Jazz maturity change quickly - re-check before locking the sync choice; Yjs is the conservative pick.
19. Spike list before committing (1 week): text layout (Pretext vs measureText) with rich runs and Devanagari/Arabic; 5k-node render at 120Hz on mid-tier laptop; Yjs doc size/IDB write latency for a 2k-node doc with 100k edits; Y.UndoManager AI-run grouping; skia-canvas PDF with embedded fonts.
