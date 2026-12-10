import type { Entry } from "@arture/assets";
import type { Engine } from "@arture/engine";
import type { Viewport } from "../viewport";
import { loadChunk, loadLibrary } from "./library";
import { insertOps } from "./ops";

export const DRAG_TYPE = "application/x-arture-asset";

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
  const size = Math.round(Math.min(page.w, page.h) * (e.kind === "icon" ? 0.18 : 0.3));
  const c = vp.toWorld(at);
  const box = { x: Math.round(c.x - size / 2), y: Math.round(c.y - size / 2), w: size, h: size };
  // repeated clicks cascade instead of stacking exactly on top of each other
  const taken = (x: number, y: number) =>
    engine.store.childIds(pageId).some((id) => {
      const n = engine.store.get(id);
      return n?.x === x && n?.y === y;
    });
  while (!at && taken(box.x, box.y)) {
    box.x += 24;
    box.y += 24;
  }
  const r = vp.apply(`Add ${e.name.replaceAll("-", " ")}`, insertOps(e, box, pageId, set, mono));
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
