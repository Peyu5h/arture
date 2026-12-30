import type { Box } from "../model/place";
import { blank, extent, feathered, grown, type Raster } from "./raster";

export function part({ w, data }: Raster, b: Box): Raster {
  const out = new Uint8Array(b.w * b.h);
  for (let y = 0; y < b.h; y++) {
    const at = (b.y + y) * w + b.x;
    out.set(data.subarray(at, at + b.w), y * b.w);
  }
  return { w: b.w, h: b.h, data: out };
}
export function laid(p: Raster, b: Box, w: number, h: number): Raster {
  const out = blank(w, h);
  for (let y = 0; y < b.h; y++)
    out.data.set(p.data.subarray(y * b.w, (y + 1) * b.w), (b.y + y) * w + b.x);
  return out;
}

// larger or smaller and with a softer edge, worked out only where something is chosen
export function refined(a: Raster, grow: number, feather: number): Raster {
  const e = extent(a);
  if (!e || (!grow && !feather)) return a;
  const more = Math.ceil(Math.max(0, grow) + feather * 3) + 2;
  const [x, y] = [Math.max(0, e.x - more), Math.max(0, e.y - more)];
  const [r, b] = [Math.min(a.w, e.x + e.w + more), Math.min(a.h, e.y + e.h + more)];
  const box = { x, y, w: r - x, h: b - y };
  let p = part(a, box);
  if (grow) p = grown(p, grow);
  if (feather) p = feathered(p, feather);
  return laid(p, box, a.w, a.h);
}
