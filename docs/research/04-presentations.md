# 04 - AI Presentations: Presenton teardown + state of the art + build recommendation

Research date: 2026-12-05. Presenton clone: `/tmp/arture-refs/presenton` (HEAD 2026-12-03, v0.9.12-beta, ~12k stars). Read-only; nothing run.
Paths below are relative to that clone unless stated.

## 1. Stack, layout, license

| Item | Finding |
|---|---|
| Backend | FastAPI, Python 3.11 only (`servers/fastapi/pyproject.toml`), SQLModel + alembic (sqlite/postgres/mysql), `fastmcp`, `python-pptx` (declared, used for font/template helpers), `llmai==0.3.15` (their own multi-provider LLM client), `mem0ai` (chat memory), `fastembed-vectorstore`, `pdfplumber` + `@llamaindex/liteparse` (docs). ~60k LOC Python. |
| Frontend | Next.js 16.4.6, React 19.2.6, Redux Toolkit, Tailwind 3, TipTap 3, recharts, **Konva** canvas editor (`servers/nextjs/components/slide-editor`). |
| Desktop | Electron wrapper (`electron/`), plus Docker (`Dockerfile`, nginx, chromium pinned). |
| Export | Not in this repo. `scripts/sync-presentation-export.cjs` downloads a prebuilt tarball `presenton-export-core-opensource-*.tgz` from `github.com/presenton/presenton-export/releases`. That repo contains only a README (binary releases, **source not published, license unstated**). The node runner is `scripts/run-presentation-export.mjs` (`runTask` from `@presenton/export-core`, Puppeteer under the hood). Not on npm. |
| License | **Apache-2.0** (`LICENSE`, `pyproject.toml`). Safe to port code/prompts with attribution + NOTICE. Template JSONs and PPTX-derived assets under `templates/` and `layouts.json` carry unknown third-party provenance (images extracted from commercial-looking decks): do NOT copy template art. Export-core is a closed binary: cannot be reused/audited. |

Two generation modes (`GET_ENV PresentationGenerationMode = both|standard|smart`):
- **standard**: template layouts (JSON) + structured content filling (the classic pipeline, section 2).
- **smart** (newer, `utils/llm_calls/generate_smart_presentation.py`): the LLM writes the whole deck as Tailwind HTML `<section class="h-[720px] w-[1280px]">` per slide, streamed with delimiters. This is where variety comes from; a static analyzer (`utils/smart_slide_layout.py`, HTMLParser, no browser) rejects overflow/clipping/negative-margin hacks and retries (max 8 attempts).

## 2. Generation pipeline (standard mode)

Files: `api/v1/ppt/endpoints/presentation.py` (`/create`, `/prepare`, `/stream/{id}`, `/generate`, `/generate/async`), `outlines.py`, `utils/llm_calls/*`.

```
upload docs / prompt
  -> /files (parse: liteparse/pdfplumber -> text)            services/documents_loader.py
  -> /create  (store presentation row: content, n_slides, tone, verbosity, language, template)
  -> /outlines/stream  LLM#1  outline (SSE, streamed JSON)    generate_presentation_outlines.py
       optional web search first (own query LLM call: generate_web_search_query.py; Tavily/Exa/Brave/Serper/SearXNG/native)
  -> /prepare  LLM#2  layout selection: list[int] per slide   generate_presentation_structure.py
  -> /stream/{id}  for each slide SEQUENTIALLY:
        LLM#3 content fill (JSON schema of the chosen layout)  generate_slide_content.py
        yield slide chunk (SSE)
        asyncio.create_task(asset fetch)  <- runs while next slide's LLM call runs
        yield {"type":"slide_assets", slide_index, slide} when assets land
  -> final SSECompleteResponse, persist slides, export on demand
```

**Outline** schema (`utils/get_dynamic_models.py`): `slides: list[{content: str(100..1200 chars, <=MAX words)}]` with `min_length=max_length=n_slides` baked in dynamically. Content is markdown (`## title` + bullets/table). Key prompt lines (system):
- "Slide outlines are a user-visible content plan, not a production brief." / never emit "create a bar chart" meta text; for charts emit a markdown table with numbers.
- "Never refer to 'this presentation', 'this slide'... Start directly with the subject, claim, finding."
- "Vary audience-facing content structures... bullets, comparisons, chronological facts, tables, or metrics."
- "Give each slide one clear purpose... do not repeat the same facts across slides."
- verbosity tiers: ~20 / 40 / 60 words per slide.

**Layout selection** (`generate_presentation_structure.py`): one call, output `{"slides":[int,...]}` (length = n_slides). Input is `presentation_layout.to_string()` = list of `### Slide Layout: i / Name / Description` (optionally + JSON schema), plus outline. Rules quoted: "Adjacent slide layouts should be different unless instructed", "Don't select layout with image unless content contains image", "numeric table -> chart layout supporting n-1 charts for n columns", "TOC layout only if content is a TOC". Cheap: one call for the whole deck, index output.

**Content fill** (`generate_slide_content.py`): system prompt = rules + "Follow this response schema exactly: {layout.json_schema}"; schema is the layout's pydantic/JSON schema with `__image_url__`/`__icon_url__` stripped and `__speaker_note__` (100-500 chars) injected. Image/icon fields are LLM-authored *prompts* (`__image_prompt__`, icon query), assets resolved after. Rules: max char limits per field ("rephrase, don't clip"), `<latex>` tags for math, markdown emphasis. Retry loop `generate_structured_with_schema_retries` (validate -> feed error back).

**Images**: `services/image_generation_service.py`. Providers: pexels, pixabay (stock: raw prompt), gemini_flash, nanobanana_pro, gpt-image-2 variants, comfyui (workflow JSON with injected prompt/seed/size), open_webui, any openai-compatible. Generated providers get `prompt.get_image_prompt(with_theme=True)` = prompt + theme style suffix. Target size derived from the element's box (`image_target_sizes_from_template`) and mapped to nearest provider ratio. Global lock unless parallel enabled; placeholder fallback; failure becomes a per-slide warning, never aborts the deck.

**Theme**: `templates/v2/theme.py` builds a compact `ThemeProfile` (palette + fonts extracted from the template) and an LLM selects semantic roles (`ThemeRoleSelection`, IDs validated against the profile, deterministic fallback). Theme = colors (bg, text, accents, graph colors) + fonts; applied at render time, so recolor is free.

**Streaming to UI**: SSE events `status`, `response{type:chunk|slide_assets}`, `complete`, `error` (`models/sse_response.py`). The server literally streams a partial JSON string `{ "slides": [ ` + one slide JSON per chunk + ` ] }` so the client's incremental JSON parser can render slide N while N+1 is generating. Resume after reconnect: generation continues after the last persisted slide. Async variant: `/generate/async` -> task id -> `/status/{id}` polling; `webhook_event.py` for callbacks.

**Smart mode** prompt (quote): "You are an expert presentation designer and frontend engineer... Use real Chart.js charts for quantitative evidence... Treat overflow-free layout as a hard validation requirement." Output delimiter format `<!-- SLIDE_START --><section data-slide-type=... data-slide-title=...>...</section><!-- SLIDE_END -->`; sanitizer regexes strip html/head/style/iframe/forms/event handlers/`javascript:`/unsafe chart scripts; charts need unique `#chart-xxxxxx` canvas + IIFE init; font-size step-down ladder 48,43,36,32,28,24,20,18,16,14; 80-130 words on visual slides. Single long LLM call streamed, slides emitted as each `SLIDE_END` is seen.

## 3. Layout/template system

NOT React-component+zod in current code. It is **JSON "Template V2"**:
- A template (`templates/<name>/template.json`, 16 built-in: general, modern, standard, swift, ...) = `merged_components` (reusable blocks with `variants`) + `layouts[]` (`SlideLayout{id, description, components[]}`); coordinates in a fixed 1280x720 space (`templates/v2/models/layouts.py`, `elements.py`).
- Element types: `text, text-list, container, image, table, vector (line/polygon/ellipse), svg, chart, infographic, flex, grid, group`. Charts: bar/hbar/stacked/line/area/pie/donut/scatter/radar/polar_area. Infographics are a typed catalog (`utils/infographic_catalog.py`: metrics, timeline, roadmap, process, framework, cycle, funnel, comparison, matrix, hierarchy, mind map).
- The LLM never sees geometry. Each layout is compiled into a **content JSON schema** (names from semantic annotations, e.g. `card_heading`, `card_description`, repeated items = arrays with min/max items, per-field `maxLength` from text-capacity analysis). `SlideLayoutModel{id,name,description,json_schema}` is what the pipeline passes around.
- Same JSON renders two ways: Konva editor (`TemplateV2KonvaSlide.tsx`) and HTML (`lib/template-v2-json-to-html.ts`) for preview/export. Closest analogue to our "shared canvas engine" idea.
- **Custom template from PPTX** (`api/v1/ppt/endpoints/template.py`, `templates/v2/certified_generation.py`, 4.6k LOC): (1) closed export-core `pptx-to-json` gives raw element trees + slide screenshots; (2) vision LLM per slide returns `SemanticSlideManifest` (component partition by source index, per-editable-element name/decorative/is_icon/icon_type/color) - prompt in `GENERATE_SLIDE_LAYOUT_SYSTEM_PROMPT` ("smallest useful reusable visual regions; repeated collection = ONE component; names from structure never sample content; descriptions 15-30 words"); (3) `DETECT_VISUAL_DATA_REGIONS` converts raster charts/tables to real chart/table/infographic elements; (4) `GENERATE_FLEXIBLE_REGIONS` turns repeated items into flex/grid so count can vary; (5) `GENERATE_TEXT_CAPACITY` sets max chars per text box and expands boxes; (6) `CLUSTER_SIMILAR_COMPONENTS` merges variants across slides into `merged_components`; (7) preview render + LLM feedback loop (`_generate_preview_candidate`, up to N rounds) compares rendering to source image; (8) theme extraction. Everything validated with pydantic + retry prompts (`_json_repair_prompt`, `_model_validation_repair_prompt`).
- **Layout pick by LLM**: only description text + index (see section 2). Descriptions are generated at template time, so selection stays cheap and works for custom templates.

## 4. Export

- PPTX and PDF both via closed `@presenton/export-core` driven by Puppeteer: Next.js route `app/(export)/pdf-maker/PdfMakerPage.tsx` renders every slide as DOM at 1280x720 (themes/fonts applied, charts via browser Chart.js), the runner then prints to PDF or walks the DOM/Konva JSON to emit editable PPTX ("Fully editable PPTX export": native text boxes, shapes, tables, charts per README). Task type `export` takes a URL + cookie + title (`services/export_task_service.py`, subprocess with timeout, stdout tail, output scoped per user). `pptx-to-html` / `pptx-to-json` are sibling task types.
- Fidelity tricks visible: fixed 1280x720 coordinate space everywhere; local font catalog + uploaded fonts (`templates/pptx_font_utils.py`, `font_uploads.py`, fonttools); text capacity estimation so PPTX text does not overflow when fonts differ; icons as SVG recolored (`lib/svg-color.ts`); chart elements native (not images); LaTeX rendered separately.
- We cannot reuse this; must build our own (section 6).

## 5. Provider abstraction and cost

- `enums/llm_provider.py`: ollama, deepseek, openai, google, vertex, **azure**, bedrock, openrouter, fireworks, together, cerebras, anthropic, litellm, lmstudio, custom (OpenAI-compatible), codex (ChatGPT OAuth). One wrapper lib (`llmai`) with `JSONSchemaResponse`, streaming events, reasoning config. Config from env/UI (`utils/llm_config.py`, `user_config.py`).
- Defaults `gpt-4.1` / `gemini-2.5-flash` (`constants/llm.py`). ONE model for every step (no per-step tiering) - a clear gap for us.
- Cost levers actually present: schema-constrained JSON (non-strict for structure call), `disable_thinking`/reasoning effort env, verbosity word budgets, per-slide small prompts (only that slide's outline + its layout schema), one-call layout selection by index, outline word caps (`MAX_OUTLINE_CONTENT_WORDS`), stock images (Pexels/Pixabay) as default zero-cost path, parallel asset fetch overlapped with next-slide LLM, dynamic `min_length=max_length=n` schemas to avoid retries, ollama model catalog for local. Token/metrics estimation in `utils/llm_utils.py`.
- Image providers listed in section 2; icon search separate (`api/v1/ppt/endpoints/icons.py`).

## 6. Editing after generation

- Manual: Konva editor (drag/resize/rotate, per-element toolbars, tables, charts, infographics, undo history) per the editor README; smart-HTML slides use `SmartHtmlEditor.tsx` + selection overlay.
- Per-slide AI edit: `POST /slide/edit` (`utils/llm_calls/edit_slide.py`): prompt + current slide content JSON + layout schema -> structured edited content ("Do not change Image prompts and Icon queries if not asked"); `/slide/edit-html` for smart slides; `select_slide_type_on_edit.py` re-picks layout when the edit needs a different one. Regenerate whole deck: `POST /{id}/regenerate`.
- **Chat agent** (`services/chat/`): tool-calling loop with a very explicit prompt (inspect before edit; 1-based user vs 0-based tool index; reuse existing "blocks" instead of inventing primitives; real chart/table elements not images; keep inside 1280x720). Tools: getTemplateSummary, searchSlide, getSlideAtIndex(elementPath|componentId), getAvailableLayouts/Blocks/Infographics, getContentSchemaFromLayoutId, addNewSlideLayout, addElement/updateElement/deleteElement, addComponent/updateComponent, addInfographic, saveSlide, readSourceDocuments, theme tools. Context budgeting + mem0 memory (`context_budget.py`, `memory_layer.py`). Good design to copy, heavy memory layer is not.

## 7. API and MCP

- REST: `POST /api/v1/ppt/presentation/generate` (sync, returns `{presentation_id, path, edit_path}`), `/generate/async` + `GET /status/{id}`, smart: `/api/v2/ppt/presentation/generate/smart/async`; `/edit`, `/derive`, `/template/all`. Request fields: `content, slides_markdown[], instructions, tone, verbosity(concise|standard|text-heavy), web_search, n_slides, language, template, include_table_of_contents, include_title_slide, files[], export_as(pptx|pdf), trigger_webhook` (`models/generate_presentation_request.py`). API keys (`services/api_keys.py`), webhooks.
- MCP: `mcp_server.py` (fastmcp) auto-generates tools from `openai_spec.json` via an allowlist of `RouteMap`s (generate/async, template list, template upload, status) - tiny surface on purpose ("keep this allowlist intentionally small so an LLM can reliably select the presentation workflow"); 10-min upstream timeout; internal 1h session token.

## 8. Web survey (2026; vendor blogs are biased - low confidence on rankings)

- **Gamma**: 3.0 added a chat Agent; **Gamma 5 (2026-10-06)** rebuilt the editor: agents may write custom code/draw shapes on a freeform canvas, work in a sandbox that generates images, researches the web and *reviews its own output* (automated checks for text off-slide, bad crops); prefers *illustrations over AI photos*; thousands of human+AI templates. Slides are responsive web "cards", not fixed 16:9 (siliconangle.com 2026/10/06; sacra.com "RIP AI Slides").
- **Beautiful.ai**: "Smart Slides" - constraint-based templates that re-flow as content changes; strongest brand consistency, least free-form.
- **Pitch / Plus AI / Presentations.AI**: Plus = add-on inside PowerPoint/Google Slides; Presentations.AI markets branded exportable PPTX (competitor claim: others "break layouts on export").
- **Claude / ChatGPT / Genspark / Kimi / Manus**: slides became a *feature of general agents*. Claude native PPTX (Oct 2025), Claude for PowerPoint add-in (Feb 2026), won brand-template adherence in a Plus AI comparison; ChatGPT better on images; neither "presentation-ready" without cleanup. Genspark Gen-1 Slides: own model (reportedly MiniMax-based) as default for Standard; Kimi Slides takes PDF/Word/PPTX/Excel inputs, Nano Banana Pro for visuals, custom templates. Sacra thesis: "slide generation is code generation" (HTML/React/SVG/PPTX-structure) and standalone AI-slides category is collapsing into suites with brand/context. Tome pivoted away.
- **What makes output non-generic** (synthesis of Presenton prompts + Gamma 5 + sources): (1) a narrative outline with one purpose per slide and concrete facts/numbers, not topic lists; (2) real research/source grounding; (3) layout variety driven by content *shape* (comparison, timeline, metric, quote, process) with an adjacency-repeat rule; (4) real native charts/tables/infographics, never chart images; (5) a coherent but swappable theme (palette + 2 fonts + radius/density tokens) rather than default blue/gradient; (6) consistent illustration style over random stock photos; (7) a render-and-check loop (overflow, contrast, crop) before showing the slide; (8) brand kit/template ingestion; (9) bans on meta-language ("this slide shows").

## 9. Export libraries (verified with `npm view`, 2026-12-05)

| Package | Version | Note |
|---|---|---|
| pptxgenjs | 4.0.1 (MIT, last publish 2025-06-26) | De-facto JS PPTX writer: text runs, shapes, images, tables, native charts, master slides, notes. Stale 5+ months but stable and runs server and browser. **Primary pick.** |
| pptx-automizer | 0.9.4 | Template-based: open an existing PPTX and clone/modify slides. Useful for "brand template" import-then-fill, not for from-scratch. |
| dom-to-pptx | 2.1.3 | DOM -> PPTX via pptxgenjs; fast but fidelity varies; reference only. |
| officegen | 0.6.5 | Old; skip. |
| puppeteer | 26.0.0 / playwright 1.65.2 | PDF via headless Chromium `page.pdf()` of 1280x720 pages (`@page size`); highest fidelity, same renderer as the canvas HTML. |
| @react-pdf/renderer 4.9.2, pdfkit 0.21.0, pdf-lib 1.17.1 (stale since 2022) | | Vector PDF without a browser but you must re-implement layout; pdf-lib only for post-merge/metadata. |
| konva 10.13.0 / react-konva 19.3.2 | | Canvas engine if we want Presenton-style editing; Konva `toDataURL` for thumbnails. |

Recommendations:
- **PPTX**: write our own exporter `Doc -> pptxgenjs` (element mapping table below), 1280x720 px -> 13.333x7.5 in (`px/96`). Native text boxes (autofit off, explicit sizes from the text-capacity pass), native tables, native charts (`pres.addChart`), shapes as `addShape`, images by URL/base64, speaker notes, slide master for background+theme fonts. Non-mappable elements (blend modes, complex vectors, infographics) -> rasterise that element to PNG via the same renderer and place as image (flag as "flattened"). Add a round-trip test: export -> LibreOffice headless -> PNG -> pixel diff vs canvas render.
- **PDF**: Playwright/Chromium printing the same HTML renderer (one slide per page, `preferCSSPageSize`, fonts embedded). Run in a worker with concurrency cap; this is also the server-side thumbnail/QA renderer.
- Avoid dom-to-pptx as the core (DOM scraping fidelity ceiling), keep as a fallback experiment.

## 10. Recommendation

### 10.1 Slide document schema (shared with canvas engine)

Slide = a page in the same document model as poster/social; presentation-specific data rides on top. Fixed 1920x1080 design space (or 1280x720 like Presenton; pick one, keep px units).

```ts
type Deck = {
  id: string; title: string; lang: string;
  theme: Theme;                       // tokens, swappable at render time
  slides: Slide[];
  meta: { brief: string; outline?: OutlineItem[]; sources?: Source[] };
};
type Theme = {
  colors: { bg:string; surface:string; text:string; muted:string; accent:string[]; chart:string[] };
  fonts: { heading:string; body:string };
  radius: number; density: "airy"|"normal"|"dense"; imageStyle: string; // style suffix for image prompts
};
type Slide = {
  id: string; size: {w:1280;h:720};
  layoutId?: string;                  // archetype used to generate (informational)
  intent: "title"|"agenda"|"statement"|"compare"|"timeline"|"metrics"|"process"|"quote"|"chart"|"gallery"|"closing";
  content: Record<string, unknown>;   // semantic fields validated by archetype zod schema (source of truth for regen)
  nodes: Node[];                      // resolved canvas nodes (same Node type as poster editor)
  notes?: string; background?: Fill; locked?: boolean;   // locked = user hand-edited, regen must confirm
  assets: { id:string; prompt?:string; query?:string; status:"pending"|"ready"|"failed"; url?:string }[];
};
// Node = shared canvas node: text | shape | image | group | table | chart | icon | infographic,
// with {x,y,w,h,rotation,z}, style refs to theme tokens ("$accent.0") not literals,
// and optional `bind: "content.cards[1].title"` linking back to the semantic field.
```

`bind` is the key trick: archetype -> nodes is a pure function `(content, theme, variantSeed) -> Node[]`; edits to a bound node write back to `content`, so "regenerate this slide's text" or "switch layout" can re-run the function without losing user edits.

### 10.2 Layout engine (variety without LLM geometry)

- Library of ~40 archetypes, each = zod schema (fields + min/max items + per-field char limits) + 2-4 *variant* renderers (flex/grid-based auto layout producing nodes; text measured with canvas `measureText`/pretext-like fit to enforce limits) + one-line description for the picker.
- Non-determinism sources: LLM choice of archetype (with "adjacent must differ, no archetype > 2x per deck" hard constraint enforced in code), seeded variant choice, theme generation, image-style selection, optional "creative" slides where a larger model emits a node tree directly (Gamma 5/Presenton-smart style) validated by the overflow checker. Keep this as an opt-in premium path.
- Custom templates later: port Presenton's PPTX->template idea in a reduced form (semantic annotation of repeated regions + text capacity), after the core is shipping.

### 10.3 Pipeline, model tiers, streaming events

| # | Step | Tier (Azure OpenAI class) | Notes |
|---|---|---|---|
| 0 | Intake: parse docs (pdf/docx/url) -> chunks; detect lang, audience, n_slides | no LLM / nano | liteparse-like extraction; cache by hash |
| 1 | Brief + research (optional): 1-3 search queries, summarise to fact cards | mini | web search provider with fact cards (number + claim + source), feeds later steps; skip if user supplied source |
| 2 | **Narrative outline**: title, audience, theme-mood, per-slide `{title, key_message, intent, facts[], visual_hint}` | **mini (best available) once** | the only step where quality matters most; structured output, streamed; user can edit outline (Gamma/Presenton both have this gate) |
| 3 | Theme: pick/generate tokens from mood + brand kit | nano, or deterministic from palette bank + LLM role pick (Presenton pattern) | emit `theme` early so slides render styled |
| 4 | Archetype pick for all slides in ONE call returning ids | nano | inputs: intent + archetype descriptions; code enforces variety rules, re-prompt only violating slides |
| 5 | **Per-slide content fill** against archetype zod schema (JSON-schema structured output, validator retry with error feedback max 2) | nano/mini, **parallel with concurrency 4**, ordered emission | small prompt: slide outline + schema + deck summary + previous slide titles (anti-repeat) + facts; include `image_prompt`/`icon_query`/`chart data` fields |
| 6 | Assets per slide (async, overlapping step 5): stock search first (query from step 5), generated image only where intent needs it; icons from icon set search | image model / Pexels | one style suffix from theme.imageStyle; failures -> placeholder + warning |
| 7 | Build nodes (pure code) + **fit/QA**: measure text, overflow, contrast, min font; auto step-down font ladder, then 1 LLM "shorten field X" retry | code, nano on retry | replaces Gamma-5-style self-review cheaply; no vision model |
| 8 | Optional polish: speaker notes, deck-level consistency pass (dup facts, numbers) | nano/mini batch | after slides visible |

Streaming events (SSE or the same event bus as other modules; ordered, idempotent, resumable by `lastEventId`):
```
deck.started {deckId}
outline.delta {i, partial}   outline.done {outline}       // user gate optional
theme.ready {theme}
slide.planned {i, intent, layoutId}                        // skeleton card appears
slide.content {i, content}                                 // text visible
slide.nodes {i, nodes}                                     // renderable (assets pending)
asset.ready {i, assetId, url}                              // image pops in
slide.warning {i, code}   slide.done {i}
deck.done {usage:{tokens,cost}}   error {i?, code, retryable}
```
Presenton lesson: emit slide JSON as soon as content exists and attach assets later; keep generation resumable after reconnect; never fail the deck on an asset failure.

Cost sketch: outline ~3k tokens out on mini, layout pick ~1k nano, 12 slides x (~1.2k in/0.4k out) nano; reasoning disabled/minimal for steps 4-8. Cache identical (schema, outline) fills; cap `MAX_SLIDES`, per-field word budgets.

### 10.4 Editing
- Per-slide: "regenerate slide" (step 5 with same archetype), "change layout" (re-run 4 for that slide + 5 to remap content, or deterministic field remap by field-name overlap), "rewrite with instruction" (edit prompt = current `content` + instruction, same schema), "variant shuffle" (change seed, no LLM). Locked/hand-edited slides ask for confirmation.
- Chat agent: port Presenton's tool-set and prompt discipline against our Node/Content model (inspect-before-edit, 1-based vs 0-based, reuse blocks, real chart/table not images), minus mem0.
- Manual editing = existing canvas engine; bound nodes sync to `content`.

### 10.5 API / MCP
REST `POST /decks/generate` {content, files, n_slides, tone, verbosity, lang, theme|brandKit, web_search, export_as}, async job + SSE + webhook, `GET /decks/{id}/export?format=pptx|pdf`. MCP: tiny allowlist (generate, status, export, list templates), as Presenton does.

### 10.6 What to port from Presenton (Apache-2.0, keep NOTICE)
Port (rewrite in TS, keep ideas/prompt text with attribution):
1. Outline prompt rules ("content not commentary", no meta-language, one purpose per slide, vary structures, numbers consistent, markdown table for chart data) - `utils/llm_calls/generate_presentation_outlines.py`.
2. Layout-selection prompt rules (adjacent differ, no image unless needed, table/graph rules) - `generate_presentation_structure.py`.
3. Content-fill prompt (schema-in-prompt, char limits "rephrase don't clip", speaker note schema injection, image prompt/icon query as fields) - `generate_slide_content.py`.
4. Dynamic exact-length schema trick (`min_length=max_length=n`) and validate-then-feed-error retry loop - `utils/llm_utils.py`, `get_dynamic_models.py`.
5. Streaming protocol: slide chunk first, assets later, resumable, failures as warnings - `presentation.py` `/stream/{id}`.
6. Smart-mode overflow rules + static layout inspector concept (`smart_slide_layout.py`) and the font-size ladder; port as our fit/QA step on nodes rather than HTML.
7. Chat agent prompt + tool taxonomy (`services/chat/prompts.py`, `tools.py`).
8. Theme role selection with deterministic fallback (`templates/v2/theme.py`).
9. Image service: provider abstraction, target-size-from-element, stock-vs-generated prompt difference, placeholder fallback (`services/image_generation_service.py`).
10. Infographic catalog list as the target for our archetype/infographic nodes (`utils/infographic_catalog.py`).
11. Later: PPTX->template semantic-annotation pipeline (`templates/v2/certified_generation.py` prompts: component partition, text capacity, similar-component clustering).

Do NOT port: Python/FastAPI/Electron shell, closed export-core (build pptxgenjs + Playwright exporters), mem0 memory layer, bundled template art/`layouts.json` assets (provenance unclear), single-model-for-all-steps config, sequential per-slide LLM calls (we parallelise with ordered emission).

Gaps Presenton leaves that we should win on: per-step model tiering, parallel fills, deterministic fit/QA before display, theme-token styling (not template-bound), a shared node model with poster editor, vision-free QA, outline-edit gate, slide-level `bind` for lossless regen.

## Sources (web)
- https://siliconangle.com/2026/10/06/exclusive-gamma-revamps-presentation-platform-to-make-output-look-more-human/
- https://sacra.com/research/rip-ai-slides-2022-2026/
- https://gamma.app/insights/introducing-gamma-3-0
- https://plusai.com/blog/chatgpt-vs-claude-for-powerpoint
- https://www.genspark.ai/blog/gen-1-slides (403 on fetch; search snippet only)
- https://www.kimi.com/help/slides/ppt-overview
- https://artificialanalysis.ai/agents/presentations
