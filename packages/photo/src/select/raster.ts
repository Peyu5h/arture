import type { Box } from "../model/place";

// how much of every px is chosen, 0 to 255, row by row
export type Raster = { w: number; h: number; data: Uint8Array };
export type How = "new" | "add" | "subtract" | "intersect";

export const blank = (w: number, h: number, v = 0): Raster => ({
  ...{ w, h },
  data: v ? new Uint8Array(w * h).fill(v) : new Uint8Array(w * h),
});

export function combine(a: Raster | null, b: Raster, how: How): Raster {
  if (how === "new" || !a) return how === "subtract" || how === "intersect" ? blank(b.w, b.h) : b;
  const out = new Uint8Array(a.data.length);
  for (let i = 0; i < out.length; i++) {
    const [x, y] = [a.data[i]!, b.data[i]!];
    out[i] = how === "add" ? Math.max(x, y) : Math.min(x, how === "subtract" ? 255 - y : y);
  }
  return { ...a, data: out };
}

export const inverted = (a: Raster): Raster => ({ ...a, data: a.data.map((v) => 255 - v) });

// the smallest box that holds everything chosen; null when nothing is
export function extent({ w, h, data }: Raster): Box | null {
  let [x0, y0, x1, y1] = [w, h, -1, -1];
  for (let y = 0, i = 0; y < h; y++)
    for (let x = 0; x < w; x++, i++) {
      if (!data[i]) continue;
      if (x < x0) x0 = x;
      if (x > x1) x1 = x;
      if (y < y0) y0 = y;
      y1 = y;
    }
  return x1 < 0 ? null : { x: x0, y: y0, w: x1 - x0 + 1, h: y1 - y0 + 1 };
}

// one line of a blur, as a window that slides; what lies past an edge counts as the edge
function slide(
  from: Uint8Array,
  to: Uint8Array,
  start: number,
  step: number,
  n: number,
  r: number,
) {
  const size = r * 2 + 1;
  const at = (i: number) => from[start + Math.min(n - 1, Math.max(0, i)) * step]!;
  let sum = 0;
  for (let i = -r; i <= r; i++) sum += at(i);
  for (let i = 0; i < n; i++) {
    to[start + i * step] = (sum + r) / size;
    sum += at(i + r + 1) - at(i - r);
  }
}
// three box blurs come very close to a round one
export function feathered({ w, h, data }: Raster, px: number): Raster {
  const r = Math.max(1, Math.round(px * 0.9));
  let [a, b] = [data, new Uint8Array(data.length)];
  for (let pass = 0; pass < 3; pass++) {
    for (let y = 0; y < h; y++) slide(a, b, y * w, 1, w, r);
    if (!pass) a = new Uint8Array(data.length);
    for (let x = 0; x < w; x++) slide(b, a, x, w, h, r);
  }
  return { w, h, data: a };
}

const FAR = 1e12;
// squared distance to the nearest zero along one line (Felzenszwalb and Huttenlocher)
function nearest(f: Float64Array, n: number, d: Float64Array, v: Int32Array, z: Float64Array) {
  let k = 0;
  v[0] = 0;
  z[0] = -FAR;
  z[1] = FAR;
  for (let q = 1; q < n; q++) {
    let s: number;
    for (;;) {
      const p = v[k]!;
      s = (f[q]! + q * q - (f[p]! + p * p)) / (2 * q - 2 * p);
      if (s > z[k]!) break;
      k--;
    }
    v[++k] = q;
    z[k] = s;
    z[k + 1] = FAR;
  }
  k = 0;
  for (let q = 0; q < n; q++) {
    while (z[k + 1]! < q) k++;
    d[q] = (q - v[k]!) ** 2 + f[v[k]!]!;
  }
}
// how far every px is from the nearest one that is chosen
function distances({ w, h, data }: Raster): Float64Array {
  const g = new Float64Array(w * h);
  for (let i = 0; i < g.length; i++) g[i] = data[i]! > 127 ? 0 : FAR;
  const n = Math.max(w, h);
  const [f, d, z] = [new Float64Array(n), new Float64Array(n), new Float64Array(n + 1)];
  const v = new Int32Array(n);
  for (let x = 0; x < w; x++) {
    for (let y = 0; y < h; y++) f[y] = g[y * w + x]!;
    nearest(f, h, d, v, z);
    for (let y = 0; y < h; y++) g[y * w + x] = d[y]!;
  }
  for (let y = 0; y < h; y++) {
    f.set(g.subarray(y * w, y * w + w));
    nearest(f, w, d, v, z);
    g.set(d.subarray(0, w), y * w);
  }
  return g;
}
// larger by some px, or smaller when it is less than nothing
export function grown(a: Raster, px: number): Raster {
  if (!px) return a;
  if (px < 0) return inverted(grown(inverted(a), -px));
  const d = distances(a);
  const data = new Uint8Array(d.length);
  for (let i = 0; i < d.length; i++)
    data[i] = Math.max(a.data[i]!, Math.min(1, Math.max(0, px + 1 - Math.sqrt(d[i]!))) * 255);
  return { ...a, data };
}
