import { dice, type Ink, oval, type Pt, stroke, times } from "@arture/assets/pen";

const DIRS: Pt[] = [
  [0, -1],
  [1, 0],
  [0, 1],
  [-1, 0],
];
// from dot to dot
const S = 100;

// one unbroken-looking line looped round a field of dots. each dot either shares a side with its
// neighbour, where the line crosses over, or turns the line back
export function loops(cols: number, rows: number, seed: number): { line: Ink; dots: Ink } {
  const r = dice(seed);
  const inside = (x: number, y: number) =>
    Math.abs(x - (cols - 1) / 2) / cols + Math.abs(y - (rows - 1) / 2) / rows < 0.56;
  const open = new Map<string, boolean>();
  // the same choice on all four quarters
  const joined = (x: number, y: number, d: number) => {
    const [dx, dy] = DIRS[d]!;
    if (!inside(x, y) || !inside(x + dx, y + dy)) return false;
    const [mx, my] = [x + dx / 2 - (cols - 1) / 2, y + dy / 2 - (rows - 1) / 2].map(Math.abs);
    const key = `${mx},${my}`;
    if (!open.has(key)) open.set(key, r.next() > 0.2);
    return open.get(key)!;
  };
  const line: Ink = [];
  const dots: Ink = [];
  for (let y = 0; y < rows; y++)
    for (let x = 0; x < cols; x++) {
      if (!inside(x, y)) continue;
      dots.push(...oval(x * S, y * S, 7.5));
      const sides = DIRS.map((_, d) => joined(x, y, d));
      const on = sides.flatMap((s, d) => (s ? [d] : []));
      const point = (turn: number, far: number): Pt => [
        (x + Math.sin(turn * (Math.PI / 2)) * far) * S,
        (y - Math.cos(turn * (Math.PI / 2)) * far) * S,
      ];
      const starts = on.length ? on : [0];
      starts.forEach((d, i) => {
        const end = on.length ? (on[(i + 1) % on.length]! + 4 - d) % 4 || 4 : 4;
        const from = on.length ? 0 : 0.5;
        const pts = times(end * 8 + 1, (k): Pt => {
          const t = k / 8;
          const near = Math.min(t, end - t);
          return point(d + t + from, on.length ? 0.5 - 0.12 * Math.min(1, near * 2) : 0.38);
        });
        line.push(...stroke(pts, 7));
      });
    }
  return { line, dots };
}
