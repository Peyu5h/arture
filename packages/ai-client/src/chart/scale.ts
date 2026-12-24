type Point = readonly [number, number];
const r1 = (n: number) => Math.round(n * 10) / 10;

export const linePath = (pts: readonly Point[]) =>
  pts.map(([x, y], i) => `${i ? "L" : "M"}${r1(x)} ${r1(y)}`).join("");

// round numbers around the data, three or four of them; from zero unless the values sit close
// together far above it, where the bends would vanish
export function ticks(min: number, max: number) {
  const from = min > 0 && min / max < 0.7 ? 0 : min;
  const raw = (max - from || Math.abs(max) || 1) / 3;
  const ten = 10 ** Math.floor(Math.log10(raw));
  const step = ten * ([1, 2, 2.5, 5, 10].find((k) => k * ten >= raw) ?? 10);
  const lo = Math.floor(from / step + 1e-9) * step;
  const at: number[] = [];
  for (let i = 0; at.length < 2 || at.at(-1)! < max - step * 1e-6; i++)
    at.push(Number((lo + i * step).toPrecision(12)));
  return { lo, hi: at.at(-1)!, at };
}

// a slice of a ring in a 1000 by 1000 box, from and to as parts of the whole; curves, since not
// every format knows arcs
export function arcPath(from: number, to: number, outer: number, inner: number) {
  // a hair of space between the slices
  const gap = to - from < 0.999 ? 0.0025 : 0;
  const [a, b] = [from + gap, Math.max(from + gap, to - gap)].map(
    (t) => t * 2 * Math.PI - Math.PI / 2,
  );
  const n = Math.max(1, Math.ceil((b! - a!) / (Math.PI / 4)));
  const at = (t: number, r: number, k = 0): Point => [
    500 + r * (Math.cos(t) - k * Math.sin(t)),
    500 + r * (Math.sin(t) + k * Math.cos(t)),
  ];
  const curve = (start: number, end: number, r: number) => {
    const step = (end - start) / n;
    const k = (4 / 3) * Math.tan(step / 4);
    let d = "";
    for (let i = 0; i < n; i++) {
      const [s, e] = [start + i * step, start + (i + 1) * step];
      d += `C${[at(s, r, k), at(e, r, -k), at(e, r)].map((p) => p.map(r1).join(" ")).join(" ")}`;
    }
    return d;
  };
  const p = (q: Point) => q.map(r1).join(" ");
  return `M${p(at(a!, outer))}${curve(a!, b!, outer)}L${p(at(b!, inner))}${curve(b!, a!, inner)}Z`;
}
