# 15 - One agent across every module, and media that does not crash

Written 2026-12-13 after the no-key agent slice (`agent: skills plans and questions`) and image crop (`web: image crop zoom focus`). Library picks stay in research 04 (slides), 05 (video and image) and 10 (docs, sheets); this file is the structure that ties them together and the engineering rules for long media. Facts marked "verify" must be checked against the installed version before code is written.

## 1. Agent structure (built, and how each module plugs in)

One runtime, one loop, per-module skills and tools. Nothing is module-specific in the loop itself.

```
user message
  -> L0 intent (code, no model): undo, delete, align, zoom, export ... (planned)
  -> worker model with:
       static prefix   SYSTEM (work order + always-on rules + skill index) + tool schemas   ~2.5k tokens, cached
       volatile tail   messages; read_doc result carries page, selection, outline, issues
  -> loop, at most 8 steps:
       read_doc -> load_skill(kind) -> show_plan -> [ask_user] -> apply_* -> fix issues -> reply
```

- **Prompt.** `SYSTEM` is a work order, not a style guide: order of tools, when to ask, the rules that hold everywhere (contrast, fit, overlap, two families, political, India). Task knowledge lives in skills. Ceiling test: prompt plus schemas under 10k characters (now 9.8k); PLAN's 6k-token ceiling is far away.
- **Skills** (`packages/ai-client/src/skills.ts`): one index line each in the prompt, the body only when `load_skill` is called. Today: poster, thumbnail, slides, edit, image, critique. Each new module adds skills, not prompt text: deck-outline and slide-layout (Phase 4), doc-write and doc-edit (5), sheet-formula and sheet-analyse (6), video-cut and captions (7). A contract test locks names and that the index matches.
- **Tools run where the document lives** (the browser), so the agent never holds a copy of the document and every write goes through `applyOps` as one undo step. Results are readable text with the page's design issues, which is what makes the fix loop work.
- **Cards.** `show_plan` is a checklist that ticks as edits land; `ask_user` blocks on the user's pick (headless runs and evals take the recommended option). Next: an approval card for destructive or paid tools (generate image, delete many), an AI cursor and outlines on touched layers, a variants grid.
- **Per-module tools** keep the same shape (read, then one validated batch):

| Module | Read | Write | Notes |
|---|---|---|---|
| Poster, thumbnail | `read_doc` | `apply_ops`, `apply_palette`, `apply_fonts`, `add_element` | done |
| Slides | `read_doc` per slide, `read_deck` (titles + layouts) | same ops per page; `set_layout(page, archetype)` | deck = pages of one doc; outline gate via `ask_user` |
| Docs | `read_doc_text(range)` (markdown with block ids) | `edit_blocks` (insert, replace, delete by block id), shown as a diff the user accepts | Tiptap transaction per batch |
| Sheets | `read_range(A1)`, `describe_sheet` (headers, types, row count) | `write_range`, `set_formula` (dry-run evaluated first), `add_chart` | never send the whole sheet; sample rows |
| Video | `read_timeline` (tracks, clips, times, captions) | `edit_timeline` ops (split, trim, move, add overlay, add caption) | media bytes never reach the model; transcripts do |

- **Context budget.** Readers return outlines, never raw content: the first 80 characters of text, sheet samples of 20 rows, timeline clips without frames. A turn that needs more calls a narrower reader again.
- **Cost.** One worker model per turn on the free tier; the router role and parallel variants only after live evals justify them. Tests and CI run the scripted mock (`apps/agent/src/script.ts`), which exercises plan and ask.

## 2. Images (built) and what is next

Built: `crop {x, y, zoom}` on image nodes, honoured by the canvas, PNG, JPG, PDF and SVG; auto focus on upload (edge-energy centroid of a 64px copy, about 4k pixel reads, no model, no dependency); crop pad, zoom and Auto focus in the inspector.

Next, in order of value per cost:
1. Double-click an image to pan and zoom it directly on the canvas (same `crop` fields, live preview, one undo step on release).
2. Adjustments (brightness, contrast, saturation, warmth) as `filters` on the node: CSS-filter-equivalent maths in Canvas2D first, the WebGL2 compositor (PLAN Phase 7) when there are more than four.
3. Face-aware focus: only if edge energy proves wrong on real photos; a small face detector in a worker, lazily loaded, licence verified.
4. Background removal: model weights licence first (research 05 section 3: BRIA models are non-commercial, BiRefNet and MODNet to verify).

## 3. Video in the browser without crashing

Browsers kill tabs for memory long before CPU matters. Every rule below is about never holding more than a fixed budget, whatever the video's length.

**The numbers that decide the design**

| Thing | Size |
|---|---|
| One decoded 1080p frame, RGBA | 1920 x 1080 x 4 = 8.3 MB |
| One decoded 4K frame, RGBA | 33 MB |
| 60 s of 1080p30 kept decoded | 1,800 frames, about 15 GB: impossible |
| Audio, 48 kHz stereo float32 | 384 KB per second; 1 hour = 1.38 GB |
| Phone tab memory before the OS kills it | low, often 1 to 2 GB (verify per device; treat as a budget, not a fact) |

**Rules**

1. **Never read a whole file into memory.** Originals are copied once into OPFS (`opfs://media/<hash>`), and mediabunny reads them by byte range (research 05 section 4.5). An `ArrayBuffer` of the whole file is a bug.
2. **Bounded frame queue.** Decode ahead of the playhead into a ring of at most 8 frames (about 66 MB at 1080p); stop feeding the decoder while `decodeQueueSize` and the ring are full. Every `VideoFrame` is `close()`d the moment it is drawn or evicted: leaked frames are the most common WebCodecs crash (research 05). A dev-mode counter of open frames fails tests if it grows.
3. **Proxies for editing.** Sources above 1080p or with long GOPs get a 540p small-GOP proxy made in the background in a worker, saved beside the original in OPFS. The timeline plays and scrubs proxies; export uses originals.
4. **Thumbnails and waveforms are tiles.** Filmstrip and waveform are made per 10 s tile at the zoom level shown and cached in OPFS by `(hash, tile, zoom)`. A 2-hour clip costs the same memory as a 2-minute one; only the visible tiles are decoded.
5. **The timeline is document data, not media.** Tracks and clips are nodes in the same Yjs engine (`clip {asset, in, out, start}`), so undo, sync and the agent's ops work unchanged, and a 2-hour edit is a few kilobytes.
6. **Export is a streamed offline loop in a worker.** For each output frame: compose on an `OffscreenCanvas`, wrap it in a `VideoFrame`, encode, close, and write the packets to an OPFS file through mediabunny's stream target. Backpressure on `encodeQueueSize`. Nothing grows with length except the file on disk. Progress, cancel and resume from the last finished segment.
7. **Audio in chunks.** Mix down 10 s at a time (`OfflineAudioContext` per chunk, about 3.8 MB), encode, and drop the chunk. Never render the whole timeline's audio at once (1.38 GB per hour).
8. **Segments and smart render.** Export in segments of about 10 s keyed by a hash of their inputs; unchanged segments are reused from the OPFS render cache, and untouched source ranges with compatible codecs can be copied without re-encoding (research 05 section 4.6; verify mediabunny's support).
9. **Probe, then fall back.** `VideoEncoder.isConfigSupported` for hardware H.264 first, then software H.264 or VP9; lazy ffmpeg.wasm only for formats WebCodecs cannot handle, and only if it fits the memory budget. Browsers without WebCodecs get a clear notice, not a broken editor (verify current Safari and Firefox support when Phase 7 starts).
10. **Storage hygiene.** `navigator.storage.persist()` on first import, a usage meter in settings, LRU eviction of proxies and render caches (never originals) when quota runs low.

**How it will be proven** (Phase 7 exit, beyond PLAN's 60-second reel):
- A soak test with a generated 2-hour 1080p clip (made in the test by encoding a counter pattern, so no binary fixture): import, scrub to 10 points, cut 20 times, export a 10-minute range. It must pass with the JS heap and open-frame count flat (within 20%) from start to end.
- A 4K import on a mid phone profile plays from proxies without the tab being killed.
- Export of the same timeline twice gives identical segment hashes, and the second export reuses them.

## 4. Slides, docs and sheets: where the "no crash" rules apply

- **Slides.** Same engine and renderer; only the visible slide and its neighbours are drawn, and thumbnails are cached bitmaps redrawn on change. A 200-slide deck is document data. PPTX export runs in a worker (library and licence: research 04, verify).
- **Docs.** Tiptap with Yjs (research 10). Very long docs: paginate only in print view, render embeds (design frames, charts) as cached images until clicked.
- **Sheets.** Canvas grid with virtual rows (Univer core or Glide Data Grid, spike in Phase 6). Formulas recalculate in a worker; the agent reads samples and writes ranges, never the whole sheet. XLSX import streams rows into the cell map in batches with progress.

## 5. Order of work

1. Done: agent prompt, skills, plan and ask cards; image crop, zoom and auto focus.
2. Done next: L0 intents, approval card, AI cursor and outlines, on-canvas image pan. Still without keys: slide-layout skill on the poster engine (pages as slides), which needs a page tool in the agent's prefix budget.
3. With a free-tier key: the first live eval baseline (Gemini key needs fixing, PROGRESS owner inputs), then tune skills by eval scores rather than by taste.
4. Phase 4 to 7 in PLAN order, each module adding its skills and tools to the table in section 1 and its no-crash proof to its exit review.
