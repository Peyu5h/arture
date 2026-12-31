import { indexBetween } from "@arture/schema";
import type * as Y from "yjs";
import type { z } from "zod";
import { type Develop, tidy } from "./develop";
import { MASK, maskMap, newId, type Photo, PIXELS, pixelsMap } from "./photo";
import { type Box, mirrored, scaled, turned } from "./place";
import {
  hasBox,
  type Layer,
  Layer as LayerShape,
  type Mask,
  type Pieces,
  type Place,
  SIDE,
  type Size,
} from "./schema";

type Omitted<T, K extends PropertyKey> = T extends unknown ? Omit<T, K> : never;
type Boxed = Pick<z.input<typeof LayerShape>, "x" | "y" | "w" | "h" | "size">;
// a box that is left out is the whole picture
export type NewLayer = Omitted<z.input<typeof LayerShape>, "id" | "index" | keyof Boxed> &
  Partial<Boxed>;
export type Painted = { pixels?: Pieces; mask?: Mask | null };
type Patch = Partial<Omit<Layer, "id" | "type">> & { node?: unknown; fill?: unknown };

const write = (m: Y.Map<unknown>, patch: object) => {
  for (const [k, v] of Object.entries(patch))
    if (v !== undefined) m.set(k, v);
    else if (m.has(k)) m.delete(k);
};

// over a certain layer, or on top
export function add(photo: Photo, layer: NewLayer, over?: string, painted: Painted = {}): string {
  const { layers, size } = photo;
  const i = over ? layers.findIndex((l) => l.id === over) : layers.length - 1;
  const index = indexBetween(layers[i]?.index ?? null, layers[i + 1]?.index ?? null);
  const whole = { x: 0, y: 0, w: size.w, h: size.h, size: [size.w, size.h] };
  const { id, ...made } = LayerShape.parse({ ...whole, ...layer, id: newId(), index });
  photo.edit(() => {
    const m = photo.stored.set(id, pixelsMap(new Map()));
    write(m, made);
    if (painted.pixels?.size) m.set(PIXELS, pixelsMap(painted.pixels));
    if (painted.mask) m.set(MASK, maskMap(painted.mask));
  });
  return id;
}

export function remove(photo: Photo, id: string) {
  photo.edit(() => photo.stored.delete(id));
}

export function change(photo: Photo, id: string, patch: Patch, as?: string) {
  const m = photo.stored.get(id);
  if (m) photo.edit(() => write(m, patch), as && `${id} ${as}`);
}

export function develop(photo: Photo, id: string, patch: Develop, as?: string) {
  const was = photo.layer(id)?.develop;
  change(photo, id, { develop: tidy({ ...was, ...patch }) }, as);
}

// another picture in the place of what a layer was made of and of what was painted on it
export function swap(photo: Photo, id: string, asset: string, at: Partial<Boxed>) {
  const m = photo.stored.get(id);
  if (!m) return;
  photo.edit(() => {
    write(m, { type: "picture", asset, ...at });
    m.set(PIXELS, pixelsMap(new Map()));
  });
}

// to its place among the layers, from the bottom
export function reorder(photo: Photo, id: string, to: number) {
  const others = photo.layers.filter((l) => l.id !== id);
  const at = Math.min(others.length, Math.max(0, to));
  if (photo.layers[at]?.id === id) return;
  const index = indexBetween(others[at - 1]?.index ?? null, others[at]?.index ?? null);
  change(photo, id, { index });
}

export function duplicate(photo: Photo, id: string): string | null {
  const l = photo.layer(id);
  if (!l) return null;
  const { id: _, index: __, ...rest } = l;
  const name = / copy( \d+)?$/.test(l.name) ? l.name : `${l.name} copy`;
  const painted = { pixels: photo.pixels(id), mask: photo.mask(id) };
  // it is made to be changed, so it does not come locked
  return add(photo, { ...rest, name, locked: false } as NewLayer, id, painted);
}

export function setMask(photo: Photo, id: string, mask: Mask | null, more = false) {
  const m = photo.stored.get(id);
  if (!m) return;
  photo.edit(
    () => {
      if (mask) m.set(MASK, maskMap(mask));
      else m.delete(MASK);
      write(m, { maskOff: undefined, maskFlip: undefined });
    },
    undefined,
    more,
  );
}

// what a brush left behind: new pieces by place, or null where nothing is painted any more
export function paint(
  photo: Photo,
  id: string,
  on: "pixels" | "mask",
  pieces: ReadonlyMap<string, string | null>,
  // the step before began it, by making what is painted on
  more = false,
) {
  const m = photo.stored.get(id);
  if (!m || !pieces.size) return;
  photo.edit(
    () => {
      const had = m.get(on) as Y.Map<unknown> | undefined;
      const map = had ?? (m.set(on, pixelsMap(new Map())) as Y.Map<unknown>);
      for (const [at, piece] of pieces)
        if (piece) map.set(at, piece);
        else map.delete(at);
    },
    undefined,
    more,
  );
}

// several layers become one, which stands where the lowest of them stood
export function merge(photo: Photo, ids: string[], into: NewLayer, pixels: Pieces): string | null {
  const all = photo.layers;
  const low = all.findIndex((l) => ids.includes(l.id));
  if (low < 0) return null;
  return photo.edit(() => {
    const top = all.findLast((l) => ids.includes(l.id))!;
    const id = add(photo, into, top.id, { pixels });
    for (const i of ids) photo.stored.delete(i);
    return id;
  });
}

// every layer goes along with a change of the whole picture
function placeAll(photo: Photo, size: Size, to: (p: Place) => Place) {
  photo.edit(() => {
    for (const l of photo.layers) {
      const { x, y, w, h, rotation, flip } = to(l);
      write(photo.stored.get(l.id)!, { x, y, w, h, rotation, flip });
    }
    photo.size = size;
    // it was drawn on the picture as it was
    photo.chosen = null;
  });
}
const whole = (v: number) => Math.min(SIDE, Math.max(1, Math.round(v)));

const middleOf = (b: Box) => ({ x: b.x + b.w / 2, y: b.y + b.h / 2 });
// where every layer goes while a crop is still being tried
export const turnedAll = (photo: Photo, box: Box, turn: number) =>
  new Map(photo.layers.map((l) => [l.id, turned(l, turn, middleOf(box))]));

// `box` is cut from the picture once everything is turned about the middle of the box
export function crop(photo: Photo, box: Box, turn = 0) {
  const at = middleOf(box);
  placeAll(photo, { w: whole(box.w), h: whole(box.h) }, (p) => {
    const t = turn ? turned(p, turn, at) : p;
    return { ...t, x: t.x - box.x, y: t.y - box.y };
  });
}

export function turn(photo: Photo, quarter: 1 | -1) {
  const { w, h } = photo.size;
  placeAll(photo, { w: h, h: w }, (p) => {
    const t = turned(p, quarter * 90, { x: w / 2, y: h / 2 });
    return { ...t, x: t.x + (h - w) / 2, y: t.y + (w - h) / 2 };
  });
}

export function mirror(photo: Photo, axis: "x" | "y") {
  const { size } = photo;
  placeAll(photo, size, (p) => mirrored(p, axis, size));
}

export function resize(photo: Photo, w: number, h: number) {
  const { size } = photo;
  const to = { w: whole(w), h: whole(h) };
  placeAll(photo, to, (p) => scaled(p, to.w / size.w, to.h / size.h));
}

// room is added or taken away round the picture; 0, 0.5 and 1 say which side stays
export function resizeCanvas(photo: Photo, w: number, h: number, ax = 0.5, ay = 0.5) {
  const { size } = photo;
  const box = { x: (size.w - w) * ax, y: (size.h - h) * ay, w, h };
  crop(photo, { ...box, x: Math.round(box.x), y: Math.round(box.y) });
}

export const canMove = (l: Layer | undefined): l is Layer =>
  !!l && l.visible && !l.locked && hasBox(l);
