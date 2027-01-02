import { box, type Cubic, type Ink, oval, type Pt, put, soft, spin, times } from "../pen.ts";

export type Paint = [fill: string, ink: Ink][];
type At = { x?: number; y?: number; turn?: number; size?: number; flip?: boolean };

// a whole picture moved, turned or made smaller
export const move = (paint: Paint, at: At): Paint =>
  paint.map(([fill, ink]) => [fill, put(ink, at)]);

// one leaf from 0,0 up to 0,-len. tip 0 is round, 1 is drawn out to a fine point
export function leaf(len: number, width: number, tip = 0.5, belly = 0.45): Ink {
  const w = width / 2;
  const y = -len * belly;
  const side = (s: 1 | -1): Cubic[] => [
    [
      [s * w * 0.75, y * 0.12],
      [s * w, y * 0.55],
      [s * w, y],
    ],
    [
      [s * w, y - (len + y) * 0.45],
      [s * w * 0.62 * (1 - tip), -len + (len + y) * (0.12 + tip * 0.3)],
      [0, -len],
    ],
  ];
  const [up, down] = [side(-1), side(1)];
  return [
    {
      at: [0, 0],
      to: [...up, [down[1]![1], down[1]![0], down[0]![2]], [down[0]![1], down[0]![0], [0, 0]]],
    },
  ];
}

// the same piece all the way round a point, r out from it
type Round = { x?: number; y?: number; r?: number; from?: number; over?: number };
export const wheel = (n: number, ink: Ink, at: Round = {}): Ink => {
  const { x = 0, y = 0, r = 0, from = 0, over = 360 } = at;
  return times(n, (i) => {
    const turn = from + (over * i) / n;
    const [px, py] = spin(turn - 90, r, x, y);
    return put(ink, { x: px, y: py, turn });
  }).flat();
};
export const beads = (n: number, r: number, size: number, at: Round = {}) =>
  wheel(n, oval(0, 0, size), { ...at, r });

// a disc with an edge of half circles
export const frill = (n: number, r: number, x = 0, y = 0): Ink => {
  const s = (Math.PI * r) / n;
  return [...oval(x, y, r), ...wheel(n, oval(0, 0, s * 1.04), { x, y, r })];
};

// both halves of a shape drawn as its left one, from the top down the middle line
export const both = (half: Pt[], mid: number): Pt[] => [
  ...half,
  ...half
    .slice(0)
    .reverse()
    .filter(([x]) => x !== mid)
    .map(([x, y]): Pt => [2 * mid - x, y]),
];

// points along a hung string between two nails, evenly spaced
export function hung(a: Pt, b: Pt, drop: number, gap: number): Pt[] {
  const at = (t: number): Pt => [
    a[0] + (b[0] - a[0]) * t,
    a[1] + (b[1] - a[1]) * t + 4 * drop * t * (1 - t),
  ];
  const fine = times(401, (i) => at(i / 400));
  const out: Pt[] = [a];
  let run = 0;
  for (let i = 1; i < fine.length; i++) {
    const [p, q] = [fine[i - 1]!, fine[i]!];
    run += Math.hypot(q[0] - p[0], q[1] - p[1]);
    if (run >= gap * out.length) out.push(q);
  }
  return out;
}

// a straight bar between two points, with flat or round ends
export function rod([ax, ay]: Pt, [bx, by]: Pt, w: number, cap = false): Ink {
  const len = Math.hypot(bx - ax, by - ay);
  const turn = (Math.atan2(by - ay, bx - ax) * 180) / Math.PI;
  const bar = cap ? soft(-w / 2, -w / 2, len + w, w, w / 2) : box(0, -w / 2, len, w);
  return put(bar, { x: ax, y: ay, turn });
}
