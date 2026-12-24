import { f } from "./geo";

type Pt = [number, number];

// a small seeded generator, so a rough edge is drawn the same way on every machine
export function rough(seed: number) {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s % 10000) / 10000;
  };
}

// a smooth line through every point (catmull rom as cubic beziers)
export function smooth(pts: Pt[], closed = false) {
  const n = pts.length;
  const at = (i: number) => pts[closed ? (i + n) % n : Math.min(n - 1, Math.max(0, i))]!;
  // a little fuller when closed, or a round shape goes flat between its points
  const k = closed ? 5.2 : 6;
  let d = `M${f(pts[0]![0])} ${f(pts[0]![1])}`;
  for (let i = 0; i < (closed ? n : n - 1); i++) {
    const [a, b, c, e] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    d += `C${f(b[0] + (c[0] - a[0]) / k)} ${f(b[1] + (c[1] - a[1]) / k)} ${f(c[0] - (e[0] - b[0]) / k)} ${f(c[1] - (e[1] - b[1]) / k)} ${f(c[0])} ${f(c[1])}`;
  }
  return closed ? `${d}Z` : d;
}

// points around a centre at the given radii: blobs, splashes, wobbly rings
export const around = (radii: number[], cx = 50, cy = 50, start = -Math.PI / 2): Pt[] =>
  radii.map((r, i) => {
    const a = start + (i * 2 * Math.PI) / radii.length;
    return [cx + r * Math.cos(a), cy + r * Math.sin(a)];
  });

// a band whose long edges come from two functions of x
export function band(top: (x: number) => number, bottom: (x: number) => number, step = 2) {
  const xs = Array.from({ length: Math.floor(100 / step) + 1 }, (_, i) => i * step);
  const side = (fn: (x: number) => number, list: number[]) =>
    list.map((x) => `${f(x)} ${f(fn(x))}`).join("L");
  return `M${side(top, xs)}L${side(bottom, xs.toReversed())}Z`;
}

// part of a ring between two radii, angles in turns from the top, clockwise
export function sector(r1: number, r0: number, from: number, to: number, cx = 50, cy = 50) {
  const p = (r: number, t: number) => {
    const a = (t - 0.25) * 2 * Math.PI;
    return `${f(cx + r * Math.cos(a))} ${f(cy + r * Math.sin(a))}`;
  };
  const big = to - from > 0.5 ? 1 : 0;
  const inner = r0 ? `L${p(r0, to)}A${r0} ${r0} 0 ${big} 0 ${p(r0, from)}` : `L${cx} ${cy}`;
  return `M${p(r1, from)}A${r1} ${r1} 0 ${big} 1 ${p(r1, to)}${inner}Z`;
}

// a tapered pen mark along a line: thick in the middle, thin at the ends
export function taper(pts: Pt[], width: number, end = 0.15) {
  const n = pts.length;
  const side = (sign: number): Pt[] =>
    pts.map(([x, y], i) => {
      const [a, b] = [pts[Math.max(0, i - 1)]!, pts[Math.min(n - 1, i + 1)]!];
      const len = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
      const w = (width / 2) * (end + (1 - end) * Math.sin((Math.PI * i) / (n - 1)));
      return [x - (sign * (b[1] - a[1]) * w) / len, y + (sign * (b[0] - a[0]) * w) / len];
    });
  return smooth([...side(1), ...side(-1).toReversed()], true);
}
