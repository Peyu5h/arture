type Px = { w: number; h: number; data: Uint8Array; cover: Uint8Array };

// how unlike the px round the covered part are to those the same way off somewhere else
function unlike({ w, h, data, cover }: Px, ring: Int32Array, dx: number, dy: number, best: number) {
  let sum = 0;
  let n = 0;
  for (const i of ring) {
    const [x, y] = [(i % w) + dx, Math.floor(i / w) + dy];
    if (x < 0 || y < 0 || x >= w || y >= h) return Number.POSITIVE_INFINITY;
    const j = y * w + x;
    if (cover[j]) return Number.POSITIVE_INFINITY;
    for (let c = 0; c < 4; c++) sum += (data[i * 4 + c]! - data[j * 4 + c]!) ** 2;
    if (++n % 64 === 0 && sum / ring.length > best) return Number.POSITIVE_INFINITY;
  }
  return sum / ring.length;
}

// the px just outside of what is covered, no more than are needed to compare
function ringOf({ w, h, cover }: Px): Int32Array {
  const out: number[] = [];
  const R = 3;
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const i = y * w + x;
      if (cover[i]) continue;
      const near =
        (x >= R && cover[i - R]) ||
        (x < w - R && cover[i + R]) ||
        (y >= R && cover[i - R * w]) ||
        (y < h - R && cover[i + R * w]);
      if (near) out.push(i);
    }
  const step = Math.max(1, Math.floor(out.length / 600));
  return Int32Array.from(out.filter((_, i) => i % step === 0));
}

const TURNS = 24;
// where the best px to put there are found, counted from the spot; null when there is no room
function source(p: Px): [number, number] | null {
  const ring = ringOf(p);
  if (!ring.length) return null;
  let [x0, y0, x1, y1] = [p.w, p.h, 0, 0];
  for (const i of ring) {
    const [x, y] = [i % p.w, Math.floor(i / p.w)];
    [x0, y0, x1, y1] = [Math.min(x0, x), Math.min(y0, y), Math.max(x1, x), Math.max(y1, y)];
  }
  const [bw, bh] = [x1 - x0 + 1, y1 - y0 + 1];
  let best: [number, number] | null = null;
  let least = Number.POSITIVE_INFINITY;
  const look = (dx: number, dy: number) => {
    const v = unlike(p, ring, dx, dy, least);
    if (v < least) [least, best] = [v, [dx, dy]];
  };
  for (const far of [1.05, 1.3, 1.7, 2.2])
    for (let t = 0; t < TURNS; t++) {
      const a = (t / TURNS) * Math.PI * 2;
      look(Math.round(Math.cos(a) * bw * far), Math.round(Math.sin(a) * bh * far));
    }
  if (!best) return null;
  // then px by px round the best one
  for (let step = Math.max(1, Math.round(Math.max(bw, bh) / 16)); step >= 1; step = step >> 1) {
    const [x, y]: [number, number] = best;
    for (let dy = -2; dy <= 2; dy++)
      for (let dx = -2; dx <= 2; dx++) look(x + dx * step, y + dy * step);
  }
  return best;
}

type Level = { w: number; h: number; v: Float32Array; k: Float32Array };
// fills in the values that are missing from those round them, smoothly: averaged down to one px and
// brought up again
function filled(w: number, h: number, v: Float32Array, k: Float32Array): Float32Array {
  const levels: Level[] = [{ w, h, v, k }];
  for (let l = levels[0]!; l.w > 1 || l.h > 1; l = levels.at(-1)!) {
    const [nw, nh] = [Math.ceil(l.w / 2), Math.ceil(l.h / 2)];
    const next = { w: nw, h: nh, v: new Float32Array(nw * nh * 4), k: new Float32Array(nw * nh) };
    for (let y = 0; y < l.h; y++)
      for (let x = 0; x < l.w; x++) {
        const i = y * l.w + x;
        const o = (y >> 1) * nw + (x >> 1);
        const m = l.k[i]!;
        if (!m) continue;
        next.k[o]! += m;
        for (let c = 0; c < 4; c++) next.v[o * 4 + c]! += l.v[i * 4 + c]! * m;
      }
    for (let o = 0; o < next.k.length; o++) {
      const m = next.k[o]!;
      if (!m) continue;
      for (let c = 0; c < 4; c++) next.v[o * 4 + c]! /= m;
      next.k[o] = Math.min(1, m);
    }
    levels.push(next);
  }
  for (let n = levels.length - 2; n >= 0; n--) {
    const [l, up] = [levels[n]!, levels[n + 1]!];
    for (let y = 0; y < l.h; y++)
      for (let x = 0; x < l.w; x++) {
        const i = y * l.w + x;
        const m = l.k[i]!;
        if (m >= 1) continue;
        // between the four nearest of the smaller one
        const [fx, fy] = [Math.max(0, x / 2 - 0.25), Math.max(0, y / 2 - 0.25)];
        const [x0, y0] = [Math.floor(fx), Math.floor(fy)];
        const [x1, y1] = [Math.min(up.w - 1, x0 + 1), Math.min(up.h - 1, y0 + 1)];
        const [tx, ty] = [fx - x0, fy - y0];
        for (let c = 0; c < 4; c++) {
          const at = (px: number, py: number) => up.v[(py * up.w + px) * 4 + c]!;
          const top = at(x0, y0) * (1 - tx) + at(x1, y0) * tx;
          const low = at(x0, y1) * (1 - tx) + at(x1, y1) * tx;
          l.v[i * 4 + c] = l.v[i * 4 + c]! * m + (top * (1 - ty) + low * ty) * (1 - m);
        }
      }
  }
  return v;
}

// puts what is found nearby over the covered part, with the light and colour the place has. false
// when there is nothing near it to take
export function heal(p: Px, amount = 1): boolean {
  const { w, h, data, cover } = p;
  const from = source(p);
  if (!from) return false;
  const shift = from[1] * w + from[0];
  const v = new Float32Array(w * h * 4);
  const k = new Float32Array(w * h);
  const src = data.slice();
  for (let y = 0, i = 0; y < h; y++)
    for (let x = 0; x < w; x++, i++) {
      const [sx, sy] = [x + from[0], y + from[1]];
      if (cover[i] || sx < 0 || sy < 0 || sx >= w || sy >= h) continue;
      k[i] = 1;
      for (let c = 0; c < 4; c++) v[i * 4 + c] = src[i * 4 + c]! - src[(i + shift) * 4 + c]!;
    }
  filled(w, h, v, k);
  for (let i = 0; i < cover.length; i++) {
    if (!cover[i]) continue;
    const m = (cover[i]! / 255) * amount;
    const a = src[(i + shift) * 4 + 3]! + v[i * 4 + 3]!;
    for (let c = 0; c < 4; c++) {
      const made = Math.min(255, Math.max(0, src[(i + shift) * 4 + c]! + v[i * 4 + c]!));
      // colours are kept multiplied with how see-through they are, so none is above it
      const to = c < 3 ? Math.min(made, Math.max(0, a)) : made;
      data[i * 4 + c] = Math.round(src[i * 4 + c]! * (1 - m) + to * m);
    }
  }
  return true;
}
