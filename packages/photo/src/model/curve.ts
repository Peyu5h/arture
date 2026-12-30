import type { Channel, Develop, Levels, Point } from "./develop";

const clamp = (v: number) => Math.min(1, Math.max(0, v));

// a smooth line through points that never swings past them (Fritsch and Carlson)
export function lineThrough(points: readonly Point[]): (x: number) => number {
  const p = [...points].sort((a, b) => a[0] - b[0]).filter((q, i, l) => q[0] !== l[i - 1]?.[0]);
  const n = p.length;
  if (n < 2) return () => p[0]?.[1] ?? 0;
  const slope = p.slice(1).map((q, i) => (q[1] - p[i]![1]) / (q[0] - p[i]![0]));
  const m = p.map((_, i) => {
    const [a, b] = [slope[i - 1], slope[i]];
    if (a === undefined || b === undefined) return (a ?? b)!;
    return a * b <= 0 ? 0 : (2 * a * b) / (a + b);
  });
  return (x) => {
    if (x <= p[0]![0]) return clamp(p[0]![1]);
    if (x >= p[n - 1]![0]) return clamp(p[n - 1]![1]);
    let i = 0;
    while (x > p[i + 1]![0]) i++;
    const h = p[i + 1]![0] - p[i]![0];
    const t = (x - p[i]![0]) / h;
    const [t2, t3] = [t * t, t * t * t];
    return clamp(
      p[i]![1] * (2 * t3 - 3 * t2 + 1) +
        m[i]! * h * (t3 - 2 * t2 + t) +
        p[i + 1]![1] * (3 * t2 - 2 * t3) +
        m[i + 1]! * h * (t3 - t2),
    );
  };
}

export const levelled = (v: number, l: Levels) =>
  l.from +
  clamp((v - l.black) / Math.max(1e-3, l.white - l.black)) ** (1 / l.mid) * (l.to - l.from);

// what each of 256 values of red, green and blue becomes through levels and curves; 0 to 1
export function lookup({ levels, curves }: Develop): Float32Array {
  const line = (c: Channel) => (curves?.[c] ? lineThrough(curves[c]) : (v: number) => v);
  const all = line("rgb");
  const own = [line("r"), line("g"), line("b")];
  const out = new Float32Array(256 * 4);
  for (let i = 0; i < 256; i++) {
    const v = all(levels ? levelled(i / 255, levels) : i / 255);
    for (let c = 0; c < 3; c++) out[i * 4 + c] = own[c]!(v);
    out[i * 4 + 3] = 1;
  }
  return out;
}
