import {
  add,
  inverted,
  type Layer,
  merge,
  type NewLayer,
  type Raster,
  setMask,
  TILE,
} from "@arture/photo";
import { Painter, type Trial } from "@arture/photo/render";
import { rasterSize } from "../choose/shapes";
import { parts } from "../parts";
import { trial } from "../reading";
import type { Session } from "../session";
import { keep } from "./stroke";

// only these layers, the lowest of them laid plainly on nothing, with something else about it
export function only(s: Session, ids: readonly string[], more: Partial<Layer> = {}): Trial {
  const low = s.photo.layers.find((l) => ids.includes(l.id))?.id;
  return new Map(
    s.photo.layers.map((l): [string, Partial<Layer>] => {
      if (!ids.includes(l.id)) return [l.id, { visible: false }];
      return [
        l.id,
        l.id === low ? { visible: true, blend: "normal", opacity: 1, clip: false, ...more } : {},
      ];
    }),
  );
}
const ALL: Trial = new Map();

// what is seen with a trial, as painted pieces of a layer as large as the picture
async function stamped(s: Session, as: Trial) {
  const out = new Map<string, string>();
  for await (const { x, y, px, side, room } of parts(s, 1, (_, v) =>
    trial(s, as, (r) => r.readRaw(v)),
  )) {
    if (!px) continue;
    for (let ty = 0; ty < side - room * 2; ty += TILE)
      for (let tx = 0; tx < side - room * 2; tx += TILE) {
        const [ox, oy] = [x + tx, y + ty];
        if (ox >= s.photo.size.w || oy >= s.photo.size.h) continue;
        const piece = new Uint8Array(TILE * TILE * 4);
        let any = 0;
        for (let row = 0; row < TILE; row++) {
          const at = ((room + ty + row) * side + room + tx) * 4;
          piece.set(px.subarray(at, at + TILE * 4), row * TILE * 4);
        }
        for (let i = 3; i < piece.length && !any; i += 4) any = piece[i]!;
        if (any) out.set(`${ox / TILE},${oy / TILE}`, s.pieces.put(piece));
      }
  }
  return out;
}

const plain = (l: Layer) => ({ name: l.name, blend: l.blend, opacity: l.opacity, clip: l.clip });

// a layer with everything that is set on it, as px that can be painted on
export async function flatten(s: Session, id: string) {
  const l = s.photo.layer(id);
  if (!l) return;
  const pixels = await stamped(s, only(s, [id]));
  s.pick(merge(s.photo, [id], { type: "paint", ...plain(l) }, pixels));
}
export async function mergeDown(s: Session, id: string) {
  const { layers } = s.photo;
  const i = layers.findIndex((l) => l.id === id);
  const under = layers[i - 1];
  if (!under) return;
  const ids = [under.id, id];
  const pixels = await stamped(s, only(s, ids));
  s.pick(merge(s.photo, ids, { type: "paint", ...plain(under) }, pixels));
}
export async function mergeAll(s: Session) {
  const ids = s.photo.layers.map((l) => l.id);
  const pixels = await stamped(s, ALL);
  s.pick(merge(s.photo, ids, { type: "paint", name: "Picture", locked: true }, pixels));
}

// what is chosen of a layer as a layer of its own
export async function lift(s: Session, id: string, cut: boolean) {
  const { chosen, photo, renderer } = s;
  const l = photo.layer(id);
  if (!chosen || !l || !renderer) return;
  const pixels = await stamped(s, only(s, [id]));
  const made = add(photo, { type: "paint", ...plain(l) } as NewLayer, id, { pixels });
  const layer = photo.layer(made)!;
  const outside = new Painter(renderer, layer, "pixels", null);
  outside.paint(outside.fill(inverted(chosen)), { mode: "erase", amount: 1 });
  keep(s, outside, { layer, side: "pixels", made: true });
  if (cut && (l.type === "picture" || l.type === "paint")) {
    const hole = new Painter(renderer, l, "pixels", null);
    hole.paint(hole.fill(chosen), { mode: "erase", amount: 1 });
    keep(s, hole, { layer: l, side: "pixels", made: true });
  }
  s.pick(made);
}

// a part of the picture stays to be seen, and the rest is hidden. with `more` it belongs to the step
// before
export function maskRaster(s: Session, id: string, area: Raster, more = false) {
  const { renderer, photo } = s;
  const layer = photo.layer(id);
  if (!renderer || !layer) return;
  setMask(photo, id, { base: 0, pieces: new Map() }, more);
  const painter = new Painter(renderer, layer, "mask", null);
  painter.paint(painter.fill(area), { mode: "paint", amount: 1, color: [1, 1, 1, 1] });
  keep(s, painter, { layer, side: "mask", made: true });
}
export function maskChosen(s: Session, id: string) {
  if (!s.chosen) return;
  maskRaster(s, id, s.chosen);
  s.pick(id, "mask");
}

// everything a layer shows, as a selection
export async function chooseLayer(s: Session, id: string) {
  const { w, h, k } = rasterSize(s.photo.size);
  const out = new Uint8Array(w * h);
  const as = only(s, [id]);
  for await (const { x, y, px, side, room } of parts(s, k, (_, v) =>
    trial(s, as, (r) => r.readRaw(v)),
  )) {
    if (!px) continue;
    for (let row = 0; row < side - room * 2 && y + row < h; row++)
      for (let col = 0; col < side - room * 2 && x + col < w; col++)
        out[(y + row) * w + x + col] = px[((room + row) * side + room + col) * 4 + 3]!;
  }
  s.choose({ w, h, data: out });
}
