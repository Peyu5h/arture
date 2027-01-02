import type { Entry } from "@arture/assets";
import type { Engine } from "@arture/engine";
import type { Viewport } from "../viewport";
import { fileUrl, loadChunk, loadLibrary } from "./library";
import { type Box, behind, boxFor, insertOps, nameOf } from "./ops";
import { pieces } from "./pieces";

// a coloured drawing of ours comes apart to be recoloured. a scene behind the page stays a picture
async function coloured(e: Entry, box: Box, pageId: string) {
  if (e.set !== "arture" || e.style !== "color" || behind(e)) return null;
  const svg = await fetch(fileUrl(e)).then(
    (r) => (r.ok ? r.text() : ""),
    () => "",
  );
  const ops = pieces(svg, box, nameOf(e), pageId);
  return ops.length ? ops : null;
}

// adds one library item centred on a point (the visible centre by default) and selects it
export async function place(
  vp: Viewport,
  engine: Engine,
  pageId: string,
  e: Entry,
  at?: { clientX: number; clientY: number },
) {
  const { sets } = await loadLibrary();
  const set = sets.get(e.set);
  const mono = e.chunk >= 0 && set ? (await loadChunk(e.set, e.chunk))[e.name] : undefined;
  const page = engine.store.get(pageId)!;
  const box = boxFor(e, page, vp.toWorld(at), Boolean(at));
  // repeated clicks cascade instead of stacking exactly on top of each other
  const taken = new Set(
    engine.store.childIds(pageId).map((id) => {
      const n = engine.store.get(id);
      return `${n?.x},${n?.y}`;
    }),
  );
  while (!at && taken.has(`${box.x},${box.y}`)) {
    box.x += 24;
    box.y += 24;
  }
  const ops = (await coloured(e, box, pageId)) ?? insertOps(e, box, pageId, set, mono);
  const r = vp.apply(`Add ${nameOf(e).toLowerCase()}`, ops);
  const id = r.ids.tmp_1;
  if (id) {
    vp.setTool("select");
    engine.select([id]);
  }
  return r;
}

export async function placeById(
  vp: Viewport,
  engine: Engine,
  pageId: string,
  id: string,
  at: { clientX: number; clientY: number },
) {
  const { byId } = await loadLibrary();
  const e = byId.get(id);
  if (e) await place(vp, engine, pageId, e, at);
}
