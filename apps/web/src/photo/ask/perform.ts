import { EditLayers, LookPhoto, type PhotoStep, Retouch } from "@arture/ai-client/photo";
import { setMask } from "@arture/photo";
import { FONTS } from "@arture/templates";
import { ensureFont } from "@/lib/font-catalogue";
import { begin, blankPicture } from "../bring";
import { maskRaster } from "../paint/stamp";
import { retouch } from "../retouch";
import type { Session } from "../session";
import { type Fetched, fetched } from "./bring";
import { Batch, wrong } from "./edit";
import { layersOf } from "./told";
import { view } from "./view";

const fail = (error: string) => ({ ok: false as const, error });

// an empty picture takes its size from what comes first
function start(s: Session, steps: readonly PhotoStep[], { photos }: Fetched) {
  const [first, ...rest] = steps;
  if (first?.do === "photo") {
    const { asset, name, w, h } = photos.get(first)!;
    begin(s, w, h, { type: "picture", name, asset, size: [w, h], locked: true });
  } else if (first?.do === "size") blankPicture(s, first.w, first.h);
  else wrong("there is no picture yet: begin with a photo or a size");
  return rest;
}

// all of them as one step back, or none
async function apply(s: Session, steps: readonly PhotoStep[]) {
  const from = await fetched(s, steps);
  await ensureFont(FONTS.sans.family);
  const rest = s.photo.empty ? start(s, steps, from) : steps;
  if (!rest.length) return;
  const { history } = s.photo;
  const top = history.undoStack.at(-1);
  const batch = new Batch(s, from);
  const size = JSON.stringify(s.photo.size);
  s.photo.part();
  try {
    s.photo.edit(() => {
      for (const q of rest) batch.run(q);
    });
  } catch (e) {
    if (history.undoStack.at(-1) !== top) {
      history.undo();
      history.clear(false, true);
    }
    throw e;
  }
  for (const [id, area] of batch.masks)
    if (area) maskRaster(s, id, area, true);
    else setMask(s.photo, id, null, true);
  if (JSON.stringify(s.photo.size) !== size) s.camera.fit(s.photo.size);
  s.changed();
}

async function edit(s: Session, q: EditLayers) {
  // half a crop or half a word is nobody's picture
  if (s.cut) s.endCrop(false);
  s.type(null);
  await apply(s, q.edits);
  return { ok: true as const, layers: layersOf(s), image: await view(s) };
}

// runs a tool of the agent on the open photo
export async function perform(s: Session, tool: string, input: unknown) {
  if (s.busy) return fail(`the person is waiting for something else: ${s.busy}`);
  try {
    if (tool === "look") {
      const { id, before } = LookPhoto.parse(input);
      if (s.photo.empty) return fail("there is no picture yet");
      if (id && !s.photo.layer(id)) return fail(`there is no layer "${id}"`);
      return { ok: true as const, ...(id && { layer: id }), image: await view(s, { id, before }) };
    }
    if (tool === "edit_layers") return await edit(s, EditLayers.parse(input));
    if (tool === "retouch") {
      const { id = s.active ?? "", ...wish } = Retouch.parse(input);
      const r = await retouch(s, id, wish);
      return r.ok ? { ...r, layers: layersOf(s), image: await view(s) } : r;
    }
  } catch (e) {
    return fail(e instanceof Error ? e.message : String(e));
  }
  return fail(`there is no tool "${tool}"`);
}
