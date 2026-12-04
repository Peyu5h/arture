# Arture - Current-State Audit (read-only)

Scope: `/mnt/data/Codes/arture`, Next 15.4.8 / React 19.2 / Fabric 5.5.2 / Hono / Prisma 6 (MongoDB) / Better Auth.
Citations are `path:line` relative to the repo root. `src/` paths omit nothing; API dir is abbreviated `API = src/app/api/[[...route]]`.
Line numbers were taken from CRLF-stripped views; they match the files as-is.

Caveats: `node_modules/` is absent, so `tsc --noEmit` could not run. The TS error count is **unknown**; see section 6. No app was launched; the editor findings come from reading code, and each is labelled "confirmed in code" or "likely".

---

## 0. Working-tree churn (the "82 modified files")

| Check | Result |
|---|---|
| `git diff --stat` | 82 files, 13425 insertions, 13425 deletions (exactly symmetric) |
| `git diff -w --stat` | empty |
| `git diff --ignore-cr-at-eol --stat` | empty |
| `git ls-files --eol` | the index holds LF; 82 working files are `w/crlf`; 304 are LF |

Verdict: **pure CRLF to LF line-ending churn, zero content change.** There is no `.gitattributes` and `core.autocrlf` is unset. Fix: add `.gitattributes` (`* text=auto eol=lf`) and run `git add --renormalize .`, or `git checkout -- .`. Do not commit the churn.

Repo hygiene noise at the root: `fix.js`, `tempjson.json`, `test-fabric-*.ts` x4, `test-pattern.ts`, `test-sanitize.ts`, `tsconfig.tsbuildinfo`. `tsconfig.json:30-31` includes `**/*.ts`, so the stray scripts are type-checked. `TODO.md` is an AI-roadmap doc. The repo has 75 commits and 306 tracked files.

---

## 1. Architecture map

### 1.1 Routes (App Router)

| Route | File | Notes |
|---|---|---|
| `/` | `src/app/page.tsx:1-40` | `"use client"`; blocks on `authClient.useSession()`; `isPending` renders a spinner (page.tsx:13-19). Logged out shows `Hero`, `FeaturesSection` and `CTASection`; logged in shows `LoggedInHome`. Pricing is commented out (page.tsx:34). |
| `/templates` | `src/app/templates/page.tsx` | Client page with infinite scroll over a client-sliced list (page.tsx:144-173) |
| `/editor/[projectId]` | `src/app/editor/[projectId]/page.tsx` | ~900-line client page |
| `/admin` | `src/app/admin/page.tsx` | 690 lines |
| `/sign-in`, `/sign-up` | `src/app/(auth)/...` | |
| `/api/*` | `API/route.ts` | Single Hono catch-all |
| (dead) middleware | `src/proxy.ts` | **Not executed.** Next 15.4 only loads `middleware.ts`; `proxy.ts` is the Next 16 name. It also exports `middleware`, but the filename is still wrong. If it ran, it would redirect `/` and share links to a non-existent `/onboarding` (proxy.ts:22-25) and match any cookie containing "auth" or "session" (proxy.ts:14-20). |

### 1.2 API (Hono, `API/routes/index.ts`)

`/auth` (Better Auth), `/projects`, `/assets`, `/proxy`, `/pixabay`, `/pexels`, `/templates`, `/pusher`, `/chat`.
Pattern: routes -> controllers -> Prisma. Responses are wrapped by `API/utils/response.ts`.

### 1.3 Data flow, editor to DB

```
fabric.Canvas events (object:added / modified / removed)
  -> useCanvasEvents (instance 1, from useEditor)     -> history.save()  (250ms debounce, snapshot JSON string)
  -> useCanvasEvents (instance 2, from page.tsx:492)  -> debouncedSave() (1000ms)
       -> useAutoSave.handleAutoSave: canvas.toJSON(whitelist) -> sanitizeCanvasJson -> JSON.stringify
       -> PUT /api/projects/:id {json: <STRING>, width, height}      (useUpdateProject.ts:15)
       -> Prisma project.update({json})  (Json column holding a JSON-in-a-string)
  -> 5s later: generateThumbnail -> base64 JPEG data URL -> PUT /api/projects/:id {thumbnailUrl: "data:image/jpeg;base64,..."}
```

### 1.4 State stores / contexts / hooks

| Layer | Contents |
|---|---|
| `src/store/` | `simpleStore.ts`, `complexStore.ts`, `agentFlowStore.ts` (141 lines), `index.ts`. These are not the source of editor truth. |
| Contexts | `contexts/agent-flow-context.tsx`, `contexts/drag-context.tsx` (the drag-and-drop bounds consumed by the editor page) |
| React state in `useEditor` (`src/hooks/useEditor.ts:33-42`) | `canvas`, `container`, `selectedObjects`, `fillColor`, `strokeColor`, `strokeWidth`, `strokeType`, `fontFamily`. This is state mirrored from the canvas. |
| Hooks | 36 hooks under `src/hooks`. Editor core: `useEditor` (1212 lines), `useHistory`, `useAutoSave`, `useCanvasEvents`, `useAdvancedZoom` (666), `useAutoResize`, `useShortcuts`, `useClipboard`. AI: `useChat`, `useAgentFlow`, `useDemoFlow`, `useAgentTools`, `useAgentContext`. |
| Server cache | TanStack Query: `["projects"]`, `["projects", id, shareToken]`, `["templates", ...]` |
| Realtime | Pusher is used only for presence (`API/routes/pusher.route.ts`, `hooks/usePusherPresence.ts`) |

Largest files, a smell indicator: `canvas-actions.ts` 1579, `useEditor.ts` 1212, `editor-bridge.ts` 927, `agent-panel.tsx` 2147, `schemas.ts` 775, `action-parser.ts` 707.

---

## 2. Canvas editor: root causes of glitches

### 2.1 Init and lifecycle

- The canvas is created inside a `useEffect` whose deps are `[init, project]` (`src/app/editor/[projectId]/page.tsx:518-692`). The cleanup calls `canvas.dispose()` (page.tsx:690). So **any change in the `project` query object destroys and rebuilds the whole canvas** and reloads it from JSON.
  - The autosave cache write targets the wrong query key. `useUpdateProject.ts:24` writes `["project", id]`, but `useProject` reads `["projects", id, shareToken]` (`hooks/projects.hooks.ts:20`). So the cache is **never updated by saves**. Consequences:
    1. After the 5-minute `staleTime` (projects.hooks.ts:32), a window-focus refetch returns a new `project` object, and the canvas is torn down and rebuilt mid-session. This is the "edits break / glitches" signature. Confirmed in code.
    2. Leaving the editor and coming back within 5 minutes shows the stale initial JSON from cache, not the latest saved edits. This looks like lost saves. Confirmed in code.
  - Under React 19 StrictMode (dev), the effect runs twice, so the canvas is disposed and recreated immediately.
- There is an early `return <EditorSkeleton/>` while loading (page.tsx:694-696), and the canvas `<canvas>` element only exists after that. The effect guards on `canvasRef.current` (page.tsx:519). Whether it re-runs after load depends on the `project` dep. It works only by accident.
- `init()` (`useEditor.ts:1149-1206`) mutates `fabric.Object.prototype` globally. It adds a workspace `Rect` named `"clip"`, then sets the history to a blank-canvas snapshot (useEditor.ts:1201-1203).
- A second `loadFromJSON` follows in the page (page.tsx:551), with three competing viewport fits: `setTimeout` 50ms and 200ms (page.tsx:646-655), `useAutoResize`, and `useAdvancedZoom` (`setTimeout(centerWorkspaceImmediate, 100)` at useAdvancedZoom.ts:500). Three writers for `viewportTransform` produce visible jumps.
- `useAutoResize.autoZoom` (`hooks/useAutoResize.ts:22-70`) runs on every `ResizeObserver` tick (useAutoResize.ts:81-83). It resets the zoom and re-centres, so **opening or closing any panel resets the user's zoom/pan**. It also sets `canvas.clipPath = clone(workspace)` asynchronously (useAutoResize.ts:66-69). That clipPath clips everything outside the workspace. It contradicts the comment at `useEditor.ts:1192-1193` ("Removed clipPath to allow elements outside"), and the clone goes stale after `changeSize`.

### 2.2 Re-render churn and listener leaks (confirmed in code)

1. `useCanvasEvents` has `onModified` in its effect deps (`useCanvasEvents.ts:120`). The page passes an **inline arrow** `() => setUnsavedChanges(true)` (page.tsx:497). The effect therefore tears down and rebuilds all Fabric listeners on every render of the page.
2. In the same effect, `canvas.zoomToPoint` is monkey-patched with a wrapper around the previous function (`useCanvasEvents.ts:32-40`). It is never restored in cleanup (useCanvasEvents.ts:111-119). Each re-run **stacks another wrapper**. After N re-runs, each zoom call runs N nested `setTimeout`s, so zoom gets slower and `isZoomingRef` flickers.
3. `useCanvasEvents` is mounted **twice**: once inside `useEditor` (useEditor.ts:169-174) with the history `save`, and once in the page (page.tsx:492-498) with `debouncedSave`. That doubles every Fabric listener, and each re-subscribes on identity changes.
4. The `editor` object is a `useMemo` over about 20 deps (`useEditor.ts:1122-1147`). That includes `selectedObjects`, `fillColor`, `save`, `canUndo` and `undo`. `save` changes whenever `historyIndex` changes (`useHistory.ts:111`). So `editor` is a new object on every selection change or history step, and everything keyed on `editor` re-runs. That includes `useAutoSave`'s callbacks (`useAutoSave.ts:422`), the `beforeunload` effect (page.tsx:475-490), the drop handler, and others.
5. React state mirrors canvas state: `selectedObjects` is held in `useEditor` **and** in the page (page.tsx:90-92) and set from both `useCanvasEvents` instances. Fill and stroke are held as React state and read back into `editor`.
6. `isZoomingRef` suppresses `object:added/modified/removed` handling for 50ms after any zoom (`useCanvasEvents.ts:72,78,85`). A zoom followed by a quick edit means **no history entry and no autosave** for that edit.
7. `window` listeners in `useAdvancedZoom` re-bind whenever any handler identity changes (`useAdvancedZoom.ts:475-530`). The deps list is long.

### 2.3 Object model, serialization, selection

- The workspace is a normal Fabric object, `name === "clip"`, found by `.find()` in many places (about a dozen sites). It is part of `toJSON` and `loadFromJSON`, and every consumer must special-case it. Examples: `useHistory.ts:42,125`, `useEditor.ts:44-49`, `thumbnail.ts:31-37`.
- `JSON_KEYS` (`lib/types.ts:292-301`) is `name, gradientAngle, selectable, hasControls, linkData, editable, extensionType, extension`. The **autosave uses a different, longer whitelist** (`useAutoSave.ts:336-375`), and history uses `JSON_KEYS`. The three serializers (autosave, history, `saveJson`) are inconsistent. Custom props can be lost between save and load.
- `sanitizeCanvasJson` (`lib/canvas-json.ts`) exists purely to patch Fabric `Pattern` fills that serialize to non-loadable objects. That is a symptom: pattern fills break `loadFromJSON`. The root-cause scripts are in the repo root (`test-fabric-pattern.ts`, `test-sanitize.ts`).
- Keyboard handling (`hooks/useShortcuts.ts:27-148`):
  - Arrow keys mutate `top/left` without firing `object:modified`, so autosave never sees them. Only the history `save()` is called.
  - The guard `activeObject.top` skips the move when `top` is `0` (useShortcuts.ts:106,115,124,133).
  - `Ctrl+S` calls `save(true)` (useShortcuts.ts:~72). That is the history `save(skip=true)`, which returns immediately (`useHistory.ts:75`). **Ctrl+S does nothing.**
  - `Ctrl+Shift+Z` is not handled; only Ctrl+Z and Ctrl+Y.
  - Plain `[`, `]` and `0` are hijacked for zoom whenever focus is not in an input.
- Text editing: the shortcut guard treats `INPUT/TEXTAREA/contentEditable` as "typing" (useShortcuts.ts:29-35). Fabric's hidden textarea is a TEXTAREA, so this mostly works. However, Delete and Backspace paths and the zoom hotkeys run on the `window`, outside Fabric's editing state.
- Clipboard (`hooks/useClipboard.ts`): ActiveSelection paste adds each child separately, which fires N `object:added` events. A `clone()` of images and groups with `crossOrigin` may taint the canvas.

### 2.4 Export (broken formats)

- `saveSvg` (`useEditor.ts:91-101`) calls `canvas.toDataURL()`, which is PNG data, and saves it with an `svg` extension. **This is not SVG.**
- `savePdf` (`useEditor.ts:77-89`) fetches the PNG data URL as a Blob and `downloadPdf` (`lib/utils.ts:52-61`) names it `.pdf`. **This is not a PDF.** `jspdf` is a dependency but is imported nowhere.
- PNG/JPG export resets the viewport, exports, then calls `autoZoom()` (useEditor.ts:65-75), which stomps the user's view. Export is a single DPR (`quality: 1`, no `multiplier`).

### 2.5 Misc editor defects

- `useEditor.useAutoSave` is a stub returning `"Idle"` (`useEditor.ts:1113-1120`). It is dead and misleading.
- `uploadedImages` live in `localStorage` per project (page.tsx:31-41, 115), not in the DB. They are lost across devices.
- `loadJson` (`useEditor.ts:126-132`) does not reset history or integrate with save.
- Zoom animations use `requestAnimationFrame` loops stored in refs (`useAdvancedZoom.ts:195-198`, 621-624). They can leave the canvas mid-animation after unmount.

---

## 3. Save / autosave

Implementation: `hooks/useAutoSave.ts` (debounce 1000ms, thumbnail debounce 5000ms, `useAutoSave.ts:230-232`), `hooks/useUpdateProject.ts`, `API/controllers/projects.controller.ts:143-210`.

| Problem | Where | Effect |
|---|---|---|
| `lastSaveRef.current = currentState` is set **before** the network call succeeds | useAutoSave.ts:392 vs 396 | If the PUT fails, the next attempt sees "no change" and shows "Saved" (useAutoSave.ts:386-390). **Silent data loss.** Confirmed in code. |
| `if (savingRef.current) return` drops saves, with no trailing re-save | useAutoSave.ts:330 | Edits made during an in-flight save are never saved until the next edit. |
| Unmount only clears timers, with no flush | useAutoSave.ts:445-454 | Navigating away within 1s of an edit **loses it**. `beforeunload` saves only the thumbnail (page.tsx:475-490), not the JSON. |
| Whole-canvas JSON, sent as a **stringified string** in a JSON body | useAutoSave.ts:399 | Prisma `Json` then stores a string value (double-encoded). Payload size scales with embedded images and sanitizer output; no diffing, compression, or size cap (`projects.schema.ts:13` is `z.any()`). Mongo's 16 MB doc cap is a cliff. |
| Thumbnail is a base64 data URL stored in the `Project` document | useAutoSave.ts:289-294; `schema.prisma:43`; `projects.schema.ts:16` | Every project doc carries a base64 JPEG. The list endpoint returns it, plus the full JSON (see section 6). Thumbnail generation also resets the viewport and zoom on the live canvas (`thumbnail.ts:85-90`) every 5 seconds of activity. |
| Wrong query key | useUpdateProject.ts:24 | See 2.1; the cache goes stale. |
| `width/height` saved from `canvas.getWidth()` (the viewport element size), not the workspace | useAutoSave.ts:400-401 | After a container resize, the project dimensions drift to the window size. The workspace rect is the real design size. |
| Zoom and viewport restore hack after save | useAutoSave.ts:405-408 | Indicates saves were disturbing the view. |
| No optimistic concurrency, no version | `projects.controller.ts:196-199`; `schema.prisma:35-54` | Last write wins. Two tabs, or a shared EDIT user, silently overwrite each other. `updatedAt` is stamped but never compared. |
| No retry, backoff, or offline queue | n/a | A single failure shows one toast; the next edit retries only by accident. |
| First load triggers a save | `object:added` fires during `loadFromJSON` into `debouncedSave` | The project is re-saved about 1s after opening, and a thumbnail 5s later (likely, not run). |
| Error labels | `projects.controller.ts:34,51` | `createProject` failure says "Failed to fetch users". |

Save state UI: `"Idle" | "Saving" | "Saved" | "Save failed"` (useAutoSave.ts:248). `setSaveState("Idle")` is set on every edit.

---

## 4. Undo / redo

Implementation: `hooks/useHistory.ts` (220 lines): a `string[]` of full `canvas.toJSON(JSON_KEYS)` snapshots, an index in `useState`, restore via `canvas.loadFromJSON`.

Why it breaks (all confirmed in code unless flagged):

1. **Base state is captured at the wrong time.** `init()` seeds history with an empty canvas (`useEditor.ts:1201-1203`). Then `save()` runs on the first `object:added` fired during project load. With `isInitialized` still false, it calls `initializeHistory()` and returns (`useHistory.ts:80-83`). That snapshots the canvas **mid-`loadFromJSON`**, with only the first object or two added, so the base is partial. Likely, since it depends on listener attach timing. Undoing to the base then shows a partly empty design. The page's later `editor?.initializeHistory?.()` (page.tsx:648) closes over a stale `editor` from the first render, which is `undefined`, so it is a no-op.
2. **Stale closure on `historyIndex`.** The debounced `setTimeout` callback in `save` reads `historyIndex` captured when the timer was created (`useHistory.ts:90-109`). The redo-branch truncation (useHistory.ts:101-103) can therefore use an old index and corrupt the stack.
3. **`save` identity changes every step**, so listeners re-subscribe (see 2.2). Events that fire during the re-subscribe gap are lost.
4. `restoreState` uses `loadFromJSON`, which is **async for images**, and clears and re-adds every object. This causes flicker, loss of selection (`discardActiveObject`, useHistory.ts:158), loss of text-editing state, and image reloads from the network. It then force-patches the workspace dims (useHistory.ts:124-148) from a pre-restore snapshot, so undoing a resize or background change is **overridden** (the workspace is reset to its current values, not the snapshot's).
5. `isRestoring` is cleared by a 50ms `setTimeout` (useHistory.ts:163-165), a race with the image loads still in flight.
6. History ignores the `isZoomingRef` window, so edits within 50ms of a zoom are skipped (`useCanvasEvents.ts:72-86`).
7. Unbounded growth: every snapshot is a full JSON string, with no cap or compaction (useHistory.ts:105). Images that were uploaded as data URLs inflate it. `statesAreEqual` `JSON.parse`s two full documents on every change (useHistory.ts:36-48).
8. Property changes made through `editor.changeX` call `save()`, but the AI agent's `executeActions` mutate the canvas through `canvas.add` and `set`, so history only captures them via `object:added/modified`. Property-only changes made with `set()` do not fire `object:modified`, so they may never reach history.
9. Whole-canvas restore on a page-level re-init (see 2.1) resets `canvasHistory` to `[blankState]`, so history is silently wiped when `project` changes.
10. `canUndo` and `canRedo` are functions returning values from state/refs. UI buttons reading them go stale unless the parent re-renders.

---

## 5. AI agent

### 5.1 Providers and models (`src/lib/llm/`)

| Purpose | Primary | Fallback | Config |
|---|---|---|---|
| chat | Gemini 2.5 Flash, JSON mime type, T=0.1, topP 0.8, 4096 tokens (`llm/config.ts:21-28,71-75`) | Gemini 2.0 Flash | timeout 25 s |
| title_generation | Gemini 2.0 Flash-Lite | Groq llama-3.1-8b | |
| analysis | Groq llama-3.3-70b | Gemini Flash | |
| quick_response | Groq 8b | Cloudflare llama-3.1-8b | |

- `.env` also lists OpenRouter keys and `GEMINI_API_KEY_2..4`; **neither is read anywhere in `src/lib/llm`**. Providers: `gemini.ts`, `groq.ts`, `cloudflare.ts`.
- `callLLM(purpose, systemPrompt, userMessage)` (`llm/index.ts:59`) is **single-turn, with no message array**. There is no tool/function-calling API, no streaming, and no structured-output schema beyond `responseMimeType: "application/json"`. Rate-limit cooldown lives in module memory (`llm/index.ts:11`), which is useless on serverless.
- Models are old for 2026, and there is no vision path in the agent despite `imageAttachments` in the schema (they are reduced to a count, `system-prompt.ts:125-127`).

### 5.2 Request path

`agent-panel.tsx` (2147 lines, one component) -> `useAIResponse` -> `POST /api/chat/ai-response` (`hooks/useChat.ts:219`) -> `generateAIResponse` (`API/controllers/chat.controller.ts:278-368`) -> `buildSystemPrompt(buildContextInfo(...))` -> `callLLM("chat")` -> `parseAIResponse` -> JSON `{message, actions[], uiComponentRequest}` back to the client. Then the client runs `executeActions(canvas, actions)` (`lib/ai/canvas-actions.ts:1527`).

There is **no streaming** (no SSE and no Pusher events for AI). Pusher is presence only.

### 5.3 Why it is deterministic / "always does the same thing"

1. **The prompt forces it.** Rule 2 of the system prompt: "For initial CREATE/MAKE requests from user: Use search_templates first" (`lib/ai/prompts/system-prompt.ts:44`). Almost every first message returns a `search_templates` action.
2. **The client then runs a hard-coded state machine**, not the model: `search_templates` is intercepted (`agent-panel.tsx:1018-1125`), hits `/api/templates`, and shows a template gallery. "Start from scratch" opens a **canned design wizard** whose field list is picked by a regex keyword matcher, `detectDesignType` (`agent-panel.tsx:63-130`), covering gym, restaurant, music, tech, sports, wedding, birthday and a generic fallback. The matcher uses naive `includes` (for example `"app"` matches "happy"/"application" and routes to "tech"). The fields per type are hard-coded (agent-panel.tsx:~1560+).
3. Wizard answers are folded into a fixed string, "Execute design creation with these specifications: ..." (`agent-panel.tsx:1822`), and a **second** LLM call is made against a system prompt containing a **hard-coded 8-action birthday example** (`system-prompt.ts:64-74`). Combined with T=0.1 and topP=0.8 (`llm/config.ts:21-28`), the model parrots that layout: dark navy gradient, gold Montserrat heading, balloon/cake/confetti vectors. This is the "same thing every time".
4. The model sees almost nothing of the canvas: only the first 10 elements, text truncated to 20 chars (`system-prompt.ts:109-116`); history is the last 4 messages at 50 chars each (`system-prompt.ts:121-122`). Layout, colour and image content are invisible. The `canvasIndex`, `summary` and image attachments are sent but ignored by the controller.
5. **Demo presets are hard-coded**: `lib/ai/demos/satyanarayan.ts` (512 lines) and `gym-poster.ts` (525 lines), with scripted "analysis phrases" with fake `durationMs` (`gym-poster.ts:12-17`) and scripted steps with `thinkingDurationMs`. `matchDemoPrompt` (`demos/index.ts:59-80`) is a keyword matcher. **But** `useDemoFlow`, `DemoFlowExecutor`, `PredefinedPrompts`, `useAgentTools`, `lib/ai/tools/*` (registry, editor-bridge 927 lines, asset-tools, schemas 775 lines) and `action-parser.ts` (707 lines) are **not imported by the editor or any route**. The grep for importers found only barrel re-exports and each other. So there is a large amount of dead code that looks like an agent framework but is not wired in. Treat it as a design sketch.
6. **Theatre, not execution**: each action is marked "running" then "complete" after `await delay(300)` **before** `executeActions` runs (`agent-panel.tsx:1176-1189`; same pattern at 1900-1935). The return value of `executeActions` (per-action success flags) is discarded. Failed actions still show a green "complete". Visible progress percentages and phases are hard-coded numbers (`setProgress(70, ...)`).
7. Parsing is brittle: `tryParseJSON` appends missing braces and strips trailing commas (`response-parser.ts:16-36`); on failure it regex-extracts `"message"` and returns **zero actions** (response-parser.ts:84-88). Non-JSON replies become plain text with no actions (response-parser.ts:79-81). There is no schema validation of actions (zod) before execution. Unknown actions return `success:false` and are ignored (`canvas-actions.ts:1566-1570` region).
8. The action vocabulary is tiny and imperative: spawn_shape, add_text, modify_element, search_images (Pixabay), gradient or solid background. There is no layout engine, no grid or constraint system, and no template-instantiation primitive. `lib/design/*` (colour theory, typography, rules) exists and is used only in `suggest_palette`, `suggest_fonts` and `audit_design` (`canvas-actions.ts:1371-1500`), not in generation.

### 5.4 DB models

`StreamingSession`, `StreamingEvent`, `SessionAction`, `UIComponentRequest` (`prisma/schema.prisma:273-370`) are **unused by any route or controller**. Only the type names appear in TS types. `ChatConversation` and `ChatMessage` are used (persistence of chat). `Asset` + Pinecone (`lib/vector-db.ts`, `lib/ai/asset-analyzer.ts` using LangChain + Gemini embeddings) are used by the admin asset ingestion (`assets.controller.ts:5-6`), not by the agent loop.

---

## 6. Performance

### 6.1 Page-load causes

| Cause | Evidence |
|---|---|
| Landing page is a client component gated on a session round-trip. Logged-out users see a spinner, then hydrate the hero. There is no SSR HTML content and no SEO payload. | `src/app/page.tsx:1,9-19` |
| Hero ships `framer-motion`, three large blurred pulsing orbs (`blur-[80-120px]` with `animate-pulse`), `Particles`, `BorderBeam`, `RainbowButton`, a noise SVG, and a Safari mock that loads a full-size Cloudinary PNG screenshot. | `src/components/hero.tsx:51-64,67-72,95-200` |
| FeaturesSection runs a permanent `setInterval` carousel plus a framer-motion layer. | `features-section.tsx:31-37` |
| Logo is loaded from Cloudinary on every page, plus `gridBg` from a remote SVG. | `navbar.tsx:57`, `tailwind.config.ts:12-14` |
| `GET /api/projects` returns **every field of every project, including the full canvas `json` and the base64 thumbnail**, with no `select`, no pagination and no index. The dashboard (`LoggedInHome` / `RecentDesigns`) calls it. | `projects.controller.ts:41-48`; `hooks/projects.hooks.ts:7-14` |
| `GET /api/templates` likewise returns the full `json` for every template. `/templates` then slices client-side. | `templates.controller.ts:41-46`; `templates/page.tsx:144-173` |
| Editor load waterfall: JS bundle -> session -> `GET /api/projects/:id` (full JSON) -> `new fabric.Canvas` -> `loadFromJSON` (images) -> 50ms and 200ms re-fits. The whole editor tree (every sidebar, the 2147-line agent panel, fabric 5, all hooks) is statically imported by one client page. There is no `next/dynamic` anywhere in `src`. | `editor/[projectId]/page.tsx:1-72` |
| `ReactQueryProvider`, `ThemeProvider` and two Toasters wrap every route, and the root layout is not a server-rendered shell around content. | `src/app/layout.tsx` |
| Fonts: only `Inter` is loaded via `next/font`. The theme tokens name `Source Serif 4` and `JetBrains Mono`, which are never loaded (`globals.css` `--font-serif`/`--font-mono`), and the editor lets users pick fonts via a sidebar (`font-sidebar.tsx`). | `layout.tsx:8`; `globals.css:~93-94` |
| Image config allows only four hosts (`next.config.mjs:4-20`). Thumbnails are base64 data URLs rendered through `next/image` (which bypasses optimisation for data URIs). | `recent-designs.tsx:264-271` |

### 6.2 Heavy deps

- `@imgly/background-removal` is dynamically imported (`hooks/useBackgroundRemoval.ts:80`), which is good. `onnxruntime-web` is declared directly (`package.json`) but not imported by app code; it is only needed transitively, so remove the direct dep.
- Declared but effectively unused: `jspdf` (no import), `formik` and `yup` (verify), `react-color` + `react-colorful` (two pickers), `material-colors`, `jsonwebtoken` + `bcrypt` (bcrypt is a native module and Better Auth does its own hashing), `jsdom` as a runtime dependency, `@hono/node-server`, `@langchain/google-genai` (in an admin-only path), `@pinecone-database/pinecone`, `motion` **and** `framer-motion`, `react-icons` and `lucide-react`, `@tailwindcss/postcss` mixed with a v3-style config.
- `COEP: credentialless` + `COOP: same-origin` is applied to `/editor/*` (`next.config.mjs:68-76`). This breaks third-party popups, such as the Google OAuth popup, and cross-origin images that lack CORP. It needs justification (SharedArrayBuffer for WASM threads or ONNX) that the code does not use.

### 6.3 Server and DB

- **No indexes beyond chat tables.** `Project` has none on `userId` (`schema.prisma:35-54`), yet every query filters on `userId` (`projects.controller.ts:41-46,93-98`). `ProjectShare.projectId` is unindexed, as are `Template.category/displayOrder`, `Asset.type/category/tags`, and `Session.userId`.
- Mongo + Prisma: `Json` blobs in the hot `Project` document make every list and metadata read pay for the canvas. A split into `project` (meta) and `projectDocument` (json + version) is needed.
- Prisma client is global-cached only in non-production (`lib/prisma.ts:9`). That is correct for serverless only if connections are pooled; MongoDB Atlas connection counts can spike on serverless.
- N+1 and chattiness: `updateUserProject` does 2 reads before the write (`projects.controller.ts:165-179`).
- `getConversations` includes the last message plus a `_count` per conversation (chat.controller.ts:45-59), fine at small scale.

### 6.4 Build and type safety

- `next.config.mjs:25-30`: `eslint.ignoreDuringBuilds: true` and `typescript.ignoreBuildErrors: true`. The build can never fail on types.
- **TS error count: unknown.** `node_modules/` is absent, so `npx tsc --noEmit` cannot run (`npx --no-install tsc` reported TypeScript is not installed). Evidence of bad types in the code: `@ts-ignore` and `@ts-expect-error` in `useEditor.ts` (for example 1041, 1049, 1095), `//@ts-ignore` on the `useAutoSave` call (page.tsx:468) whose signature mismatches the editor type, widespread `(project as any)`, and `as unknown as` casts in the AI code. `tsconfig.json:30-31` also type-checks stray root scripts. Re-run `npm i && npx tsc --noEmit | grep -c "error TS"` before any rebuild decision.
- `webpack` custom config: `.wasm` as `asset/resource`, `fs/path/crypto: false` (`next.config.mjs:36-52`). Next 15 builds with Turbopack in dev by default only with `--turbopack`; the script is `next dev`.

---

## 7. Security (prioritised)

| Sev | Finding | Evidence |
|---|---|---|
| **Critical** | **Authz bug: any logged-in user can edit any project that has at least one EDIT share link**, because the share lookup is not scoped to the caller or token (`findFirst({projectId, permission:"EDIT"})`). Project IDs are cuids and may leak via share URLs. | `projects.controller.ts:172-180` |
| **Critical** | **Hard-coded fallback JWT secret `"your-secret-key"`**. If `BETTER_AUTH_SECRET` is unset, anyone can mint a Bearer JWT with an arbitrary `sub` and impersonate any user on every `authMiddleware` route. Better Auth sessions are not plain HS256 JWTs of this shape, so this custom path is also an unneeded auth surface. | `API/middlewares/auth.ts:15,61` |
| High | **CORS `origin: "*"` with `credentials: true`** on the whole API (browsers reject the combo, but it signals no origin policy). With no CSRF protection beyond SameSite cookies, state-changing routes are exposed. | `API/route.ts:8-17` |
| High | **`/api/proxy/svg` is unauthenticated and the allow-list uses `hostname.includes(domain)`**, so `res.cloudinary.com.evil.example` passes. `fetch` follows redirects with no size or timeout limit, and the result is served from the app origin as `image/svg+xml` with a 1-year `Cache-Control`: open proxy, SSRF via redirect, and stored-XSS-style SVG served same-origin. | `API/routes/proxy.route.ts:14-38` |
| High | **Share-link delete is not scoped**: it checks project ownership, then deletes the share by `shareId` without verifying that share belongs to that project. A user can delete other projects' shares. Shares have no expiry set at creation and no revoke-all. `Project.isPublic/shareToken` are set but never read. | `projects.controller.ts:317-338,236-249` |
| High | Pusher auth signs **any `presence-*` channel** for anonymous users, with no check that the caller may access that project. Anyone can join a project's presence channel and see collaborator names and emails (`user.email` in channel data). Also `anonymousCounter` is process-local. | `API/routes/pusher.route.ts:20-23,37-57` |
| High | **Secrets in client bundles / compose**: `NEXT_PUBLIC_CLOUDINARY_SECRET` is passed in `docker-compose.yml:21` (a `NEXT_PUBLIC_` secret ships to browsers). Code reads `NEXT_PUBLIC_PEXELS_API_KEY` and `NEXT_PUBLIC_PIXABAY_API_KEY` (client-exposed provider keys), plus `NEXT_PUBLIC_UNSPLASH_CLIENT_ID`. `.env` is gitignored and was never committed (`git log -- .env` is empty), but compose carries values inline. Rotate any key that ever sat in a `NEXT_PUBLIC_` var. |
| Medium | Admin is the single hard-coded email `admin@gmail.com`: `const isAdmin = user.email === ADMIN_EMAIL`. Anyone who registers that address (email verification is not enforced) becomes admin. The `admin()` plugin from Better Auth is enabled but unused here. | `templates.controller.ts:9-12`; `lib/auth-server.ts:6-8,26` |
| Medium | **No rate limiting** on AI (`/chat/ai-response` burns paid Gemini/Groq quotas per user with no cap), uploads, or auth. The only "rate limit" is a per-process LLM cooldown map. | `llm/index.ts:11-22` |
| Medium | Input validation gaps: `json: z.any()` unbounded (`projects.schema.ts:6,13`); `updateData` copies `body.*` raw keys after validating `result.data` (`projects.controller.ts:188-192`); a manual `JSON.parse` of the body. The chat `context.elements: z.array(z.any())` is unbounded and flows into the prompt (prompt-injection and cost). |
| Medium | `GET /api/projects/:id?share=` uses optional auth and returns the **full project**; tokens are nanoid(32), which is good, but there is no expiry by default and no audit. `permission:"EDIT"` anonymous editing is blocked (`authMiddleware` on PUT), which is the safe default. |
| Low | `console.log("[AI_REQUEST]", message.slice(0,100))` logs user prompts (`chat.controller.ts:297`). Error strings like "Failed to fetch users" mislabel failures. |
| Low | `bcrypt` and `jsonwebtoken` are installed but Better Auth handles passwords; remove. 2FA/organization/admin plugins are enabled with no UI or use. |

---

## 8. UI / landing

Homepage contents (logged out): `Hero` (`components/hero.tsx`) -> `FeaturesSection` -> `CTASection` -> `Footer`. `PricingSection` is commented out (`page.tsx:34`).

- **Hero:** headline "Create stunning designs with ease"; the body copy is truncated mid-sentence ("no design experience."); a "Create a project" button (creates an untitled project instantly, or opens the auth dialog) and a dead "Inspire me" button with no handler (hero.tsx ~128-150). A badge placeholder is an empty `<div className="py-3">` (hero.tsx:76). Product proof is a single compressed screenshot of the editor in a Safari frame, copied from an October 2025 build.
- **Features:** three generic cards ("AI Prompt to Design", "Fully Editable Canvas", "Smart Templates") whose claims ("thousands of Indian-specific templates", "culturally perfect designs instantly") are not backed by the product. The template DB is small and the agent only does the canned flows above.
- **CTA:** a heading and a sentence that ends in "let AI" with no CTA button inside the section (`cta-section.tsx:54-57`). Footer links to `#features`, `#pricing` and `#contact` anchors that do not exist (`footer.tsx:7-14`).
- Visual language: the generic "AI slop" pattern: pulsing violet/blue blurred orbs, gradient text, glassmorphism cards, border-beam, rainbow button, particles, "Sparkles" icons on everything, `font-light tracking-tighter` Inter 100px headline. No real brand identity, imagery, or template previews.
- **Theme tokens** (`src/app/globals.css`): a shadcn "default blue" oklch palette (`--primary: oklch(0.6231 0.188 259.8)`), `--radius: 0.375rem`, `--font-sans: Inter`, with stray `--hu-*` tokens (a Hugeicons-style leftover) and `--color-1..5` rainbow tokens (`globals.css:~100-130`). `@theme inline` at `globals.css:214`.
- **`tailwind.config.ts` is dead under Tailwind v4.** `globals.css` has `@import "tailwindcss"` but no `@config`, so the v3-style config (colours as `hsl(var(--x))` wrapping oklch variables, duplicate `chart` keys at lines ~54-64, a `gridBg` URL) is ignored or, if loaded, would produce invalid colours. Tokens must live in `@theme`.
- Dark is the default theme (`layout.tsx:33`); the canvas checkerboard is hard-coded.
- Editor UI: Canva-clone layout (left tool rail, top navbar, bottom footer, right agent panel), built from shadcn primitives with 39 stock UI files, not a distinct product language.

---

## 9. Tests

`__tests__/` has 4 files, 384 lines in total including `jest.setup.ts` mocks. They are **not meaningful**:
- `api/health.test.ts` asserts `true === true` and `2+2 === 4`.
- `components/Canvas.test.tsx` asserts a locally constructed object literal, and that a mocked `global.fabric.Canvas` is "defined".
- `integration/app.test.ts` asserts `1+1 === 2` and an object literal.
- `utils/canvas-utils.test.ts` (121 lines) tests the **mock** defined in the test file (a local fake canvas), not `src/lib/canvas-utils.ts`.

Zero coverage of save, history, the agent parser, API authz, or Fabric serialization. They all pass by construction. No e2e tests. Jest config maps `canvas` to `jest.setup.ts` (jest.config.ts:18). These four files are also among the "modified" CRLF-churn files.

---

## 10. Prioritised root causes (owner's complaints -> causes)

1. **Canvas is destroyed and rebuilt by React deps** (page.tsx:692 `[init, project]`) combined with the wrong query key (`useUpdateProject.ts:24` vs `projects.hooks.ts:20`). Causes: glitches after 5 minutes of focus refetch, stale reopen, wiped history. *(glitches, "edits break", "saving unreliable")*
2. **Listener and identity churn.** The inline `onModified` dep (page.tsx:497; `useCanvasEvents.ts:120`) plus un-restored `zoomToPoint` monkey-patch (`useCanvasEvents.ts:32-40`) plus doubled `useCanvasEvents` plus an `editor` `useMemo` that rebuilds on every selection (`useEditor.ts:1122-1147`). *(glitches, laggy zoom)*
3. **Autosave can silently lose data**: `lastSaveRef` set before success (`useAutoSave.ts:392`), the `savingRef` early return that drops edits (useAutoSave.ts:330), no flush on unmount, no retry, no versioning (last-writer-wins), whole-JSON-as-string payloads, Ctrl+S is a no-op (`useShortcuts.ts` -> `useHistory.ts:75`), arrow-key edits are never autosaved. *(saving unreliable)*
4. **Undo/redo design**: whole-canvas JSON snapshots restored with async `loadFromJSON`; base state taken mid-load (`useHistory.ts:80-83`); stale `historyIndex` in the debounce closure (useHistory.ts:101); workspace override on restore (useHistory.ts:124-148); unbounded memory. *(undo broken)*
5. **The "agent" is a scripted wizard, not an agent**: the prompt forces `search_templates` (`system-prompt.ts:44`), a client regex state machine and canned forms (`agent-panel.tsx:63-130,1822`), a hard-coded birthday example at T=0.1 (`system-prompt.ts:64-74`, `llm/config.ts:21-28`), single-turn `callLLM`, no tool calling, no streaming, no vision, the model sees 10 elements, fake "complete" animation before execution (`agent-panel.tsx:1176-1189`) with results discarded. The real agent code (tools registry, executor, demos) is dead. *(deterministic, useless)*
6. **Payload and query design**: list endpoints return whole canvases plus base64 thumbnails with no index (`projects.controller.ts:41-48`, `schema.prisma:35-54`); the landing page is client-rendered behind a session fetch (`page.tsx`); one huge statically imported editor bundle. *(slow loads)*
7. **Security holes**: the EDIT-share authz bug (`projects.controller.ts:172-180`), the fallback JWT secret (`auth.ts:15,61`), the proxy host check (`proxy.route.ts:21`), unauthenticated Pusher presence, no rate limiting, a hard-coded admin email.
8. **Dead and inconsistent infrastructure**: `proxy.ts` is never loaded; `tailwind.config.ts` is ignored under v4; broken PDF and SVG export; `ignoreBuildErrors` hides the type errors; 4 vacuous tests; three unused AI-session DB models; roughly 3k lines of unused AI-tool code.
9. **No template library**: a `Template` model (`schema.prisma:218-234`) with no seed data, no taxonomy tooling, no preview rendering, no search index, and admin-only create via a hard-coded email. Templates are loaded by copying full JSON client-side (`template-card.tsx:30`). The agent gallery returns at most 6 templates (`agent-panel.tsx:1086`). *(no real template library)*
10. **Weak homepage**: see section 8.

---

## 11. Salvage list

### Keep / port

| Item | Where | Why |
|---|---|---|
| Asset taxonomy and the global asset model idea (`AssetType` SHAPE/ICON/FRAME/PLACEHOLDER/BACKGROUND/TEXT_STYLE/DECORATION, tags/theme/color/size/metadata) plus the Pinecone embedding ingestion idea | `prisma/schema.prisma:173-216`; `lib/vector-db.ts`; `lib/ai/asset-analyzer.ts`; `assets.controller.ts` | A reasonable taxonomy; port the schema and ingest pipeline to a new vector store |
| Design intelligence | `lib/design/{color-theory,typography,design-rules}.ts` | Palette, font pairing and contrast-audit logic is pure TS and independent of Fabric. Reuse it as agent tools. |
| `sanitizeCanvasJson` knowledge | `lib/canvas-json.ts`, `test-fabric-pattern.ts` | Documents the Fabric pattern-fill serialization failure. Informs the new document schema (do not serialize Fabric patterns). |
| Image filter catalogue | `wasm/src/filters.rs` (18 filters, intensity ranges, categories), `lib/wasm/types.ts`, `lib/wasm/fallback.ts` (364 lines JS fallback) | Filter metadata and maths are reusable. See the WASM verdict below. |
| Crop/filter UI | `components/editor/image-tools/{crop-tool,filter-panel}.tsx` | Usable UX reference |
| Background removal wrapper | `hooks/useBackgroundRemoval.ts` (dynamic import, abort, progress) | Keep the pattern; keep it lazy |
| Stock-image provider routes | `API/routes/{pixabay,pexels}.route.ts`, `hooks/use{Pixabay,Pexels,Unsplash}.ts`, `lib/cloudinary*.ts` | Working integrations; move keys to server-only and add caching |
| Presets and sizes | `components/logged-in-home.tsx:19-69` (poster, resume, invitation, card, Instagram, YouTube, Facebook) | Good starting size catalogue |
| Content knowledge | `lib/ai/demos/satyanarayan.ts` (`PUJA_THEMES`, `MARATHI_TEXTS`, `HINDI_TEXTS`), `gym-poster.ts` themes | Real Indian-market niche content. Convert it into proper templates and text/theme data, not scripted flows. |
| Share and presence concept, project share model | `ProjectShare` + `usePusherPresence.ts` | Keep the concept; rewrite the authz |
| Auth choice | Better Auth with Google and email | Fine to keep or swap |
| Zoom/pan feature set (wheel, pinch, space-drag, touch) | `hooks/useAdvancedZoom.ts` | Behaviour spec only; the implementation should be rewritten around one viewport owner |

### WASM verdict

`wasm/` is 1872 lines of Rust, compiling to a 69 KB `.wasm`. **It is scalar per-pixel CPU loops** (`wasm/src/lib.rs:52-90`); the WebGPU path in `gpu.rs` and `shaders.rs` is mostly scaffolding (2 `gpu` references in `lib.rs`). It is used by exactly one hook, `useImageProcessor.ts`. A WebGL/WebGPU or Canvas 2D filter, or `OffscreenCanvas` in a Worker, gives the same result with no Rust toolchain. Keep the filter metadata only. Drop the toolchain unless profiling shows a need.

### Throw away

- `src/components/editor/agent/agent-panel.tsx` (2147-line monolith) and the client wizard state machine
- `src/lib/ai/demos/*` as flows (keep the data), `useDemoFlow`, `DemoFlowExecutor`, `PredefinedPrompts`
- `lib/ai/tools/*`, `action-parser.ts`, `useAgentTools`: dead, and incompatible with a real tool-calling loop. Re-derive the action vocabulary from `schemas.ts` if useful.
- `useHistory.ts`, `useAutoSave.ts`, `useCanvasEvents.ts`, `useEditor.ts`, `useAutoResize.ts`, `useAdvancedZoom.ts`: replace with a command-based document model
- `StreamingSession`/`StreamingEvent`/`SessionAction`/`UIComponentRequest` models
- `src/proxy.ts`, `tailwind.config.ts`, `src/store/*` (unused), `fix.js`, `tempjson.json`, `test-*.ts`, `tsconfig.tsbuildinfo`
- the four test files (vacuous)
- `bcrypt`, `jsonwebtoken`, `jspdf` (unused), `formik`/`yup`, `react-color` or `react-colorful` (pick one), `motion`/`framer-motion` duplicate, direct `onnxruntime-web`, `jsdom` runtime dep
- Hero/CTA/features marketing copy and visuals

### Rebuild guidance (inputs for the next agent)

1. Own a single **document model** (JSON schema with versioning) separate from Fabric. Fabric (or Konva, PixiJS or a custom renderer) is a view of it. Use a **command/patch history** (undo = inverse patches; use something like Immer patches or Yjs `UndoManager`), not whole-canvas snapshots.
2. A **single viewport owner** and a canvas that is created exactly once per editor mount (a ref plus an imperative controller). React state never mirrors canvas state; use a selector/subscribe store (zustand or similar).
3. Save as **versioned patches or whole docs with `If-Match` on a revision**; flush on `visibilitychange` and `pagehide` (`sendBeacon`/`keepalive`); retry with a queue; thumbnails generated server-side or in a Worker and uploaded to object storage (R2); the `Project` meta row is separate from its document blob.
4. Agent: provider-agnostic tool-calling with streamed responses (SSE) and **validated** tool schemas (zod), a multi-turn history, a canvas summary plus a rendered screenshot for a vision model, higher temperature plus diverse few-shot or retrieval from the template and asset library, and actions applied transactionally as one undo step with real success reporting.
5. Make the landing page a **server component** with static content, a real template gallery preview from the DB (cached, thumbnails only), and no session gate for rendering.
6. DB: indexes on `Project.userId`, `ProjectShare.projectId`, `Template.category/displayOrder`, `Asset.type/category`; drop `json` from list queries; a thumbnail URL instead of base64.
7. Fix the security items in section 7 before any public deploy.
