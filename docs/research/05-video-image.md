# 05 - Video + Image editing research

Date: 2026-12-05. Reference clone: /tmp/arture-refs/openreel (read-only, nothing executed).
Confidence: openreel section = read from code. Web sections = search snippets; items marked (verify) were not confirmed against primary docs.

## 1. OpenReel Video teardown

**License:** MIT (`LICENSE`, (c) 2024-2026 Augustus Otu). Safe to copy patterns and code. ~11k tracked files, "130k+ LoC", beta.

**Stack:** pnpm monorepo. React 19 + zustand 4 + Vite 5 + Tailwind/Radix. `apps/{web,desktop(Electron),image,studio,cloud}`; `packages/{core,image-core,agent,agent-runner,collab,creation-*,fxpkg,ui,i18n}`.
Key deps (`packages/core/package.json`): `mediabunny`, `@mediabunny/aac-encoder`, `@ffmpeg/ffmpeg` (+core-mt, fallback only), `three`, `onnxruntime-web`, `@mediapipe/tasks-vision`, `gsap`, AssemblyScript WASM (FFT, WAV, beat detect). Web app uses `idb-keyval`. Image app uses `@imgly/background-removal` (AGPL - see section 3).

**Timeline data model** (`packages/core/src/types/timeline.ts`, 755 lines):
- `Timeline { tracks, markers, ... }`; `Track { id, type, role, clips[], transitions[], locked, syncLock... }`. Transitions live on the track, referencing clips.
- `Clip { id, mediaId, trackId, startTime, duration, inPoint, outPoint, effects[], audioEffects[], transform, blendMode, colorGrading, volume, fade, automation, keyframes[], speed, reversed, timeInterpolation (optical flow), stabilization, ... }`. Time in seconds (floats), not integer frames/ticks.
- `Keyframe { id, time, property: string, value: unknown, easing, bezierHandles?, roving? }` - flat per-clip list keyed by dotted property string (even audio plugin params: `effect.nativeplugin:<id>.<key>`). Simple, but untyped `value`.
- `Transition { id, clipAId, clipBId?, edge?: 'in'|'out', type, duration, params }`.
- `Transform { position, scale, rotation, anchor, opacity, fitMode, crop, rotate3d, perspective }`.
- Also: nested sequences (`timeline/nested-sequence-engine.ts`), multicam, adjustment layers, markers/review.

**Undo/redo** (`actions/`): command pattern. `Action {type:'clip/trim'...params}` -> `ActionExecutor` -> handlers in `actions/handlers/*`; `inverse-action-generator.ts` builds inverse; `action-history.ts` stores `{action, inverseAction, groupId}` with burst coalescing and groups; `HistorySnapshot` named checkpoints. The same Action vocabulary is the agent tool surface (`packages/agent`) and collab op stream (`packages/collab`). This is the pattern to copy: one serializable action log serves undo, AI agent, and collaboration.
Image side (`packages/image-core/src/commands.ts`): `Command { apply(project)->project, inverse, merge() }` over immutable project - drag coalescing via `merge`.

**Playback** (`playback/`, `video/`):
- `MasterTimelineClock` is driven by `AudioContext.currentTime` (audio is master clock; video follows; drift tracked). rAF loop, subscribers.
- `video/renderer-factory.ts`: `requestRenderAdapter()` with 2 s timeout, rejects software (swiftshader) adapters; `Renderer` interface with two impls: `webgpu-renderer-impl.ts` and `canvas2d-fallback-renderer.ts`. `RenderLayer {texture: GPUTexture|ImageBitmap, transform, effects, blendMode}`.
- Decode: `video/parallel-frame-decoder.ts` + `decode-worker` pool sized by `device-capabilities` returning `ImageBitmap` per request; `frame-ring-buffer.ts`, `texture-cache.ts` (LRU), `dropped-frame-counter.ts`. Demux via mediabunny (`media/mediabunny-engine.ts`); proxies via ffmpeg.wasm fallback (`media/ffmpeg-fallback.ts`).
- Effects in WGSL/GLSL: `gpu-grade-wgsl.ts`, `pro-effect-shaders*.ts`, `transition-gpu-shaders.ts`, LUTs, curves, chroma key, masks, optical flow, stabilization, upscaling shaders. three.js used for overlays/3D (`overlay-three-renderer.ts`).

**Export** (`export/`): `EncoderBackend` abstraction; `webcodecs-backend.ts` (VideoEncoder/AudioEncoder + mediabunny muxer) is the main path; `export-worker.ts` runs in a worker; `export-queue.ts`; `smart-render*.ts` stream-copies untouched GOPs and re-encodes only changed segments; hardware-encoder capability probing (`browser-capabilities.ts`, `webcodecs-limits.ts`); RGBA->I420 BT.709 conversion in JS (`yuv420-sdr.ts`); loudness normalization, stems, image sequence, GIF. Desktop (Electron) routes to native ffmpeg (`desktop-native-routing`).

**Audio:** Web Audio graph (`audio/audio-engine.ts`, `audio-routing-graph.ts`): buses, sends, racks, EQ/comp/reverb etc, automation, ducking; export mix via `OfflineAudioContext`; WASM FFT/beat detection; noise reduction. Heavier than we need for MVP.

**Captions:** `captions/` - SRT/VTT/TTML/SCC/etc import/export, word-level `Subtitle{words[]}` karaoke animation styles, resegment, translate, diarization. Transcription: Whisper in a worker (`apps/web/src/workers/whisper-threads.ts`, ORT runtime plugin) - fully local.

**AI features:** `core/src/ai/` background removal for video via MediaPipe person segmentation in a worker + temporal mask smoothing, auto-reframe, subject reframe; `packages/agent` = LLM chat editor (BYO OpenAI/Anthropic key) calling the Action tools; `apps/web` docs `docs/AGENT-GUIDE.md`.

**Persistence:** IndexedDB (`storage/storage-engine.ts`, versions in `project-versions.ts`, serializer with schema migration, autosave). Render cache on OPFS: `render-cache/opfs-chunk-store.ts` (one file per segment key, one dir per project), content-hash keys (`segment-hash.ts`, with `RENDER_PIXEL_VERSION` to invalidate), `invalidation-planner.ts`, `idle-render-scheduler.ts` pre-renders during idle. Media blobs held as Blob; mediabunny reads lazily.

**Performance tricks worth copying:** audio-as-master clock; worker decode pool returning ImageBitmap; GPU texture LRU; software-GPU rejection + canvas2d fallback; idle pre-render cache keyed by content hash; smart-render stream-copy; proxy generation; a perf bench harness (`perf/edit-cost.bench.test.ts`) tracking cost of edits on a big project; immutable state with structural sharing.

**Weaknesses / do not copy:** dual WebGPU + Canvas2D + three.js renderers = triple effect maintenance; second-based float times (drift/rounding; prefer integer ticks or rational); huge surface area (VST3, Dolby, SCC, VR) is scope creep; WebGPU-only effects lose Safari/Firefox-old users; Electron desktop path means native ffmpeg diverges from web path.

## 2. Video options comparison (versions via `npm view`, 2026-12-05)

| Lib | Ver | License | Role / verdict |
|---|---|---|---|
| **mediabunny** | 1.66.5 | MPL-2.0 | Demux/mux/transcode on WebCodecs; reads/writes MP4/WebM/MKV/MOV/etc, lazy Blob reads, streaming writes, packet copy. Successor to mp4-muxer/webm-muxer (deprecated by same author). Optional WASM encoders (AAC, MP3, FLAC, AC3, ProRes). **Adopt.** MPL is file-level copyleft: fine as an unmodified dependency. |
| mp4-muxer / webm-muxer | 5.2.2 / 5.1.4 | MIT | Deprecated -> use mediabunny. |
| **WebCodecs** | native | - | Hardware decode/encode. Chrome/Edge full; Safari 16.4+ (video), Firefox shipped on desktop since 130 (verify codecs/encoders matrix). Needs fallback story. |
| @ffmpeg/ffmpeg (wasm) | 0.12.15 | MIT (core is LGPL/GPL build-dependent) | 20+MB, single-thread slow, MT needs COOP/COEP. Use only as lazy fallback (odd codecs, proxies). Vendor benchmark mediabunny 804 fps vs 12 fps on a resize/transcode - vendor claim. |
| **Remotion** | 4.0.548 | "SEE LICENSE": source-available, not OSI | Free for individuals and companies <=3 people (some pages: for-profit org <=3 employees); **4+ people needs a Company License** (pricing pages disagree: ~$25/seat/mo, or $0.01/render with $100/mo min "Automators"; enterprise from $500/mo - verify). React-as-video-renderer, SSR via headless Chrome, Lambda ~US$0.001-0.01/min compute. Excellent for templated/programmatic server video; poor fit as the interactive editor engine. If we use it, budget the license or isolate it behind a render service. |
| Etro | 0.14.1 | **GPL-3.0** | Canvas/WebGL effects compositor. GPL = avoid in proprietary SaaS. |
| Twick (`@twick/core`) | 0.15.31 | MIT | Revideo-derived timeline/editor SDK + cloud render. Young; read, don't depend. |
| Revideo (`@revideo/core`) | 0.11.0 | MIT | Fork of Motion Canvas for programmatic video, headless render. Code-first, not an editor model. |
| Motion Canvas | 3.17.2 | MIT | Generator-based animation; code-first. Not an editor. |
| diffusion-studio core | 4.0.3 | MPL-2.0 | WebCodecs + canvas compositor with layer/clip model, mediabunny-era; closest "engine as library". Worth a source read; risk: small team/bus factor. |
| omniclip | n/a (app) | MIT (verify) | Browser editor app, WebCodecs + PixiJS; reference only. |
| three / pixi.js | 0.187 / 8.23 | MIT | Pixi 8 does WebGL+WebGPU renderer and filters; good compositing base (see section 4). |

**Server render options:** (a) Remotion Lambda - turnkey, license applies; (b) ffmpeg in Cloudflare Containers / Cloud Run / Fargate / Vercel Sandbox: needs a frame source - either re-run our own WebCodecs-free renderer headless (Chromium + same scene graph, a la Remotion) or translate timeline -> ffmpeg filtergraph (limited effects parity). (c) Best parity: headless Chromium running the same renderer package, frames via `VideoEncoder` -> mediabunny. Cloudflare Containers bills per active 10 ms on top of $5/mo Workers Paid (rates unverified). Keep server render as phase 3 for AI/batch/"render on cloud" and mobile.

## 3. Image editing options

**Background removal (client):**
- `@imgly/background-removal` 1.7.0: **AGPL-3.0** (commercial license via IMG.LY). Avoid for closed-source product unless licensed. OpenReel's image app depends on it - a license trap if copied.
- transformers.js 4.3.2 (Apache-2.0) + onnxruntime-web 1.31.1 (MIT): `background-removal` pipeline merged (PR #1216, Mar 2025). Models: **RMBG-2.0 (BRIA) is non-commercial** (custom/CC BY-NC; commercial via BRIA agreement/API) - do not ship. **BiRefNet(_lite) ONNX** reported MIT (verify upstream ZhengPeng7/BiRefNet license and training-data terms). RMBG-1.4 also BRIA non-commercial. MODNet (Apache-2.0) is the small/fast option (verify). Run WebGPU EP in a worker, WASM fallback; cache model in OPFS/Cache Storage (~40-200 MB, lazy download).
- Server fallback: fal-hosted Bria/BiRefNet endpoints, or run BiRefNet in our own GPU worker.
- Video person matting: MediaPipe selfie segmentation (Apache-2.0) as OpenReel does.

**Filter/adjust pipelines:** custom fragment shaders over a single GPU texture (brightness/contrast/saturation/curves/LUT/blur/sharpen/vignette) = best control, ~200 LoC per effect; Pixi filters (`pixi-filters` community pack, MIT; v8 ships core filters) saves time and works in WebGL+WebGPU; glfx.js is dead (2012-era, WebGL1). Run as ping-pong render passes; keep 16-bit float textures for non-destructive chain. Export full-res via OffscreenCanvas in a worker.
**WASM:** photon-rs 0.3.1 (Apache-2.0) - CPU/WASM ops (resize, filters); stale-ish, useful for no-GPU fallback only. For resize/encode prefer `createImageBitmap` + `OffscreenCanvas.convertToBlob`; AVIF/JXL via WASM codecs (`@jsquash/*`) lazily.
**Crop/transform/selection:** pure scene-graph ops; no pixel work until render.

**AI generation / edit (cheap tier, prices from search - verify before commit):**
- gpt-image-1-mini: ~$0.005 low / ~$0.011 medium per 1024^2 image; edits with mask supported. OpenRouter page flags "Retiring December 1, 2026" and OpenAI docs point to newer gpt-image-2.x - **check current model IDs; abstract the model name in config.**
- FLUX.1 schnell on fal: ~$0.003/MP. Fast, cheap, weak text rendering; FLUX Fill / Kontext for inpainting/edit (pricier, ~$0.03-0.05).
- Gemini 2.5 Flash Image ("nano banana"): ~$0.039/image; strong instruction-based edit without masks.
- Azure OpenAI: gpt-image-2 GA; gpt-image-1.5 / -mini limited-access preview; users report `images/edits` 404 on 1.5 (Mar 2026). Treat Azure as optional enterprise path.
- Inpainting contract: send `{image, mask(PNG alpha), prompt}`; mask must match image dimensions. Build one `ImageGenProvider` interface (generate, edit, inpaint, upscale, removeBg) with provider adapters; route via Vercel AI Gateway or own proxy with per-user credit metering.

## 4. Recommended architecture

```
Document (shared)          Renderer abstraction          Engines
 scene graph (immutable) -> Renderer.render(frame t) ->  GPU compositor (one backend)
 + asset refs + timeline    ^ image editor: t = n/a      Decode workers (video)
 + Action log (undo/AI)     ^ video: t = time            Audio (Web Audio)
                            ^ design: t = n/a            Export (WebCodecs+mediabunny)
```

**1. One document model.** `Doc { assets, scenes, timeline? }`. Scene node = `{id, type: 'image'|'video'|'text'|'shape'|'group'|'adjustment', transform, effects[], mask?, blend, opacity, source: AssetRef}`. Design editor and image editor are a single scene with no timeline; video adds `Timeline{tracks[clips{nodeRef, start, dur, in, out, speed}], transitions}` and animatable props. Image editor layers = scene nodes; "filters" = effect nodes in the chain; background removal result = mask asset on a node (non-destructive).
- Time: integer ticks (e.g. 1/90000 s or rational fps) instead of OpenReel's float seconds.
- Keyframes: typed per-property tracks `{prop, kind:'number'|'color'|'vec2', keys[{t, v, ease, handles}]}`, not `unknown` values.
- Transitions: first-class clip-pair overlap objects; render as a shader with two input textures.

**2. Action log everywhere** (copy OpenReel): serializable `Action` + inverse, grouped/coalesced; same ops exposed as AI agent tools and (later) CRDT/collab ops. Undo stores inverse patches (not full snapshots) - OpenReel's edit-cost bench shows why.

**3. Renderer abstraction.** `interface Renderer { render(scene, t, target): void; readback(): ImageBitmap }`. Implement ONE GPU backend first: Pixi 8 (WebGL2 default, WebGPU opt-in) or hand-rolled WebGL2; keep Canvas2D only as final fallback for the existing design editor. Do NOT build three backends. Rendering runs in a worker on `OffscreenCanvas` (design canvas stays existing Fabric/Konva-like until migrated; share only the document). Effects authored once in GLSL; add WGSL later via transpile if WebGPU wins.

**4. Worker decode.** Per-asset `Demuxer` (mediabunny `Input` over `Blob`/OPFS file) -> `VideoDecoder` in a worker pool -> `VideoFrame` -> GPU texture upload via `importExternalTexture`/`texImage2D` (zero-copy where possible); frame ring buffer ahead of playhead; scrub = seek to previous keyframe then decode forward, cache by `(assetId, pts)` LRU, close frames promptly (VideoFrame leaks are the top memory bug). Proxies (540p all-intra or small-GOP H.264) generated in background for heavy sources; swap during edit, full-res at export.

```ts
// playback tick: audio is master clock
const t = audioCtx.currentTime - startCtx + startTl
renderer.render(doc, t)  // frames pulled from ring buffer; drop if late
```

**5. Media cache on OPFS.** Imported originals -> `opfs://media/<contentHash>` via `createSyncAccessHandle` in a worker (fast, random-access); thumbnails/waveforms/proxies/render-cache segments beside it keyed by hash; project JSON in IndexedDB (or OPFS file) with versioned migrations + autosave; LRU eviction + `navigator.storage.persist()`. Desktop (Tauri/Electron): same code, but allow referencing original files by path (no copy) and use native ffmpeg only as optional accelerator.

**6. Export pipeline.** Offline loop (not realtime): for frame i -> `renderer.render(doc, i/fps)` -> `new VideoFrame(canvas, {timestamp})` -> `VideoEncoder` (hw preferred, probe `isConfigSupported`) -> mediabunny `Output` (MP4/WebM, `StreamTarget` to OPFS file to avoid RAM); audio via `OfflineAudioContext` mixdown -> `AudioEncoder` (AAC via `@mediabunny/aac-encoder` if no native). Run in a worker; progress + cancel; fallback ladder: hw H.264 -> sw H.264/VP9 -> ffmpeg.wasm lazily -> server render. Later: smart-render (stream copy of untouched segments).

**7. Audio.** MVP: per-clip `AudioBufferSourceNode`/streamed decode, gain, fades, one master bus, waveform peaks cached; clock mastered by AudioContext. Defer racks/EQ/ducking.

**8. AI in pipeline.** Everything as Actions: `removeBackground(node)`, `generate(prompt)`, `inpaint(node, maskPath, prompt)`, `autoCaption(clip)`, `smartCrop`. Local first for BG removal (BiRefNet-lite/MODNet WebGPU worker) with server fallback; Whisper-tiny/base in worker for captions (as OpenReel); cloud for generation with credit metering; results stored as new assets + non-destructive node refs.

## 5. Phasing

**MVP (video + image, ~3-4 months after shared doc exists):**
- Shared doc/scene graph + Action log; WebGL2/Pixi renderer in worker; image editor: layers, crop/transform, ~12 shader adjustments (exposure, contrast, sat, temp, curves, blur, sharpen, vignette, LUT), BG removal (BiRefNet-lite local), AI generate/inpaint via one cheap provider; export PNG/JPG/WebP.
- Video: import via mediabunny, 2-6 tracks, cut/trim/split/ripple, opacity/transform keyframes, crossfade + 3-4 shader transitions, text/shape/image overlays, single audio mix with fades, auto-captions (Whisper) -> styled word-highlight text, export MP4 (WebCodecs+mediabunny) 1080p, OPFS project + media cache, thumbnails + waveform, proxies for 4K.
**Later:** color wheels/curves/LUT UI, masks/tracking, speed ramps/optical flow, nested sequences, audio racks/ducking/noise reduction, server render (headless Chromium same renderer), collab, Tauri desktop with native ffmpeg ingest/export, smart render, HDR, templates/Remotion-style programmatic API.

## 6. Decisions / risks to settle
- Do not take Remotion into the client engine (license + wrong model); revisit only for a templated server-render product, with license cost budgeted for 4+ people.
- Avoid GPL (Etro) and AGPL (@imgly/background-removal) and non-commercial weights (RMBG-1.4/2.0).
- Pin gen-image model IDs behind config; models are retiring on ~annual cadence.
- WebCodecs encode on Firefox/Safari is uneven -> capability probe + server/ffmpeg.wasm fallback; Chrome/Edge first.
- Verify: diffusion-studio core internals, omniclip license, BiRefNet ONNX license, Remotion current price page, Cloudflare Containers rates.

## Sources
Remotion license/pricing: remotion.dev/docs/license/pricing, remotion.dev/docs/lambda/cost-example. Mediabunny: mediabunny.dev, github.com/Vanilagy/mp4-muxer (deprecation notice). OpenAI gpt-image-1-mini: developers.openai.com/api/docs/models/gpt-image-1-mini. fal FLUX schnell: fal.ai/models/fal-ai/flux/schnell. Azure image docs: learn.microsoft.com/azure/ai-services/openai/how-to/dall-e. RMBG-2.0: huggingface.co/briaai/rmbg-2.0. imgly: npmjs.com/package/@imgly/background-removal. Cloudflare Containers: developers.cloudflare.com/containers/pricing.
