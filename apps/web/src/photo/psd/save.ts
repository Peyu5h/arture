import type { Layer } from "@arture/photo";
import type { Px, SavedLayer } from "@arture/photo/psd";
import { canAdjust } from "@arture/photo/psd-adjust";
import type { Trial } from "@arture/photo/render";
import { only } from "../paint/stamp";
import { PART, parts } from "../parts";
import { trial } from "../reading";
import type { Session } from "../session";
import { runPsd } from "./run";

// bytes of all layers together that a browser can still pack
const MOST = 1.2e9;
type Whole = { w: number; h: number; data: Uint8ClampedArray<ArrayBuffer> };

// the whole picture as if the layers were like this
async function seen(s: Session, as: Trial, off: AbortSignal): Promise<Whole> {
  const { w, h } = s.photo.size;
  const data = new Uint8ClampedArray(w * h * 4);
  const read = parts(s, 1, (r, v) => trial(s, as, () => r.read(v)), off);
  for await (const { x, y, px, side, room } of read) {
    if (!px) continue;
    const wide = Math.min(PART, w - x) * 4;
    for (let row = 0; row < Math.min(PART, h - y); row++) {
      const from = ((room + row) * side + room) * 4;
      data.set(px.subarray(from, from + wide), ((y + row) * w + x) * 4);
    }
  }
  return { w, h, data };
}

// only the part that holds something
function trimmed({ w, h, data }: Whole): Px | null {
  let [x0, y0, x1, y1] = [w, h, 0, 0];
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      if (!data[(y * w + x) * 4 + 3]) continue;
      if (x < x0) x0 = x;
      if (x >= x1) x1 = x + 1;
      if (y < y0) y0 = y;
      y1 = y + 1;
    }
  if (x0 >= x1) return null;
  const [tw, th] = [x1 - x0, y1 - y0];
  const out = new Uint8ClampedArray(tw * th * 4);
  for (let y = 0; y < th; y++) {
    const from = ((y0 + y) * w + x0) * 4;
    out.set(data.subarray(from, from + tw * 4), y * tw * 4);
  }
  return { x: x0, y: y0, w: tw, h: th, data: out };
}

// how strongly a mask shows is what is left of plain white under it
const WHITE = { type: "fill", fill: "#ffffff", maskOff: undefined, develop: undefined } as const;
function asMask(px: Px): Px {
  const { data } = px;
  for (let i = 0; i < data.length; i += 4) {
    data.fill(data[i + 3]!, i, i + 3);
    data[i + 3] = 255;
  }
  return px;
}

const settings = ({ name, visible, opacity, blend, clip, locked }: Layer) => ({
  name,
  visible,
  opacity,
  blend,
  clip,
  locked,
});
const EMPTY: Px = { x: 0, y: 0, w: 1, h: 1, data: new Uint8ClampedArray([0, 0, 0, 255]) };

// a photoshop file with every layer. an adjustment that has no match there is laid into what is
// under it, which then is one layer
export async function savePsd(s: Session, on: (part: number) => void, off: AbortSignal) {
  const { layers, size } = s.photo;
  const laid = layers.findLastIndex(
    (l) => l.type === "adjust" && l.visible && !canAdjust(l.develop),
  );
  const out: SavedLayer[] = [];
  let bytes = 0;
  const keep = (px: Px | null) => {
    bytes += px?.data.length ?? 0;
    if (bytes > MOST) throw new Error("There is too much in it for one file. Merge some layers.");
    return px;
  };
  if (laid >= 0) {
    const above = new Map(layers.slice(laid + 1).map((l) => [l.id, { visible: false }]));
    const plain = {
      visible: true,
      opacity: 1,
      blend: "normal",
      clip: false,
      locked: false,
    } as const;
    const px = keep(trimmed(await seen(s, above, off)));
    out.push({ ...plain, name: "Picture", px });
  }
  const rest = layers.slice(laid + 1);
  for (const [i, l] of rest.entries()) {
    on(i / (rest.length + 1));
    const adjusts = l.type === "adjust";
    if (adjusts && !canAdjust(l.develop)) continue;
    const { id } = l;
    const mask =
      s.photo.mask(id) &&
      asMask(keep(trimmed(await seen(s, only(s, [id], WHITE), off))) ?? { ...EMPTY });
    out.push({
      ...settings(l),
      ...(adjusts
        ? { px: null, develop: l.develop }
        : { px: keep(trimmed(await seen(s, only(s, [id], { maskOff: true }), off))) }),
      ...(mask && { mask: { ...mask, off: !!l.maskOff } }),
    });
  }
  const { data: whole } = await seen(s, new Map(), off);
  const own = out.flatMap(({ px, mask }) => [px, mask]).flatMap((p) => (p ? [p.data.buffer] : []));
  const m = await runPsd(
    { kind: "save", w: size.w, h: size.h, layers: out, whole },
    [...own, whole.buffer] as ArrayBuffer[],
    { off },
  );
  if (m.kind !== "saved") throw new Error("It could not be written.");
  return new Blob([m.bytes], { type: "image/vnd.adobe.photoshop" });
}
