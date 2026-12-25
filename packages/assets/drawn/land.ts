import { box, dice, type Ink, oval, type Pt, poly, put, round, stroke, times } from "./pen.ts";
import type { Art } from "./types.ts";

export type Paint = [fill: string, ink: Ink][];
export const [W, H] = [1600, 1000];

// land seen from the side: a smooth line of heights down to the bottom of the page
export const land = (heights: number[], w = W, h = H): Ink => {
  const step = w / (heights.length - 1);
  const top = heights.map((y, i): Pt => [i * step, y]);
  return ground(top, h);
};
function ground(top: Pt[], h: number): Ink {
  const ink = round(
    [[top[0]![0] - 200, top[0]![1]], ...top, [top.at(-1)![0] + 200, top.at(-1)![1]]],
    6,
  )[0]!;
  // the smooth line, then straight down and back
  const smooth = ink.to.slice(0, top.length + 1);
  const end = smooth.at(-1)![2];
  return [
    {
      at: ink.at,
      to: [
        ...smooth,
        ...([[end[0], h + 40], [ink.at[0], h + 40], ink.at] as Pt[]).map((p) => [p, p, p] as const),
      ],
    },
  ];
}
export const pine = (x: number, y: number, tall: number): Ink => {
  const w = tall * 0.24;
  return poly(
    [x, y - tall],
    [x + w * 0.5, y - tall * 0.66],
    [x + w * 0.25, y - tall * 0.68],
    [x + w * 0.8, y - tall * 0.36],
    [x + w * 0.4, y - tall * 0.38],
    [x + w, y - tall * 0.06],
    [x + w * 0.12, y - tall * 0.08],
    [x + w * 0.12, y],
    [x - w * 0.12, y],
    [x - w * 0.12, y - tall * 0.08],
    [x - w, y - tall * 0.06],
    [x - w * 0.4, y - tall * 0.38],
    [x - w * 0.8, y - tall * 0.36],
    [x - w * 0.25, y - tall * 0.68],
    [x - w * 0.5, y - tall * 0.66],
  );
};
export const pines = (
  seed: number,
  n: number,
  y: (x: number) => number,
  small: number,
  tall: number,
): Ink => {
  const d = dice(seed);
  return times(n, (i) => {
    const x = ((i + d.from(0.1, 0.9)) * W) / n;
    return pine(x, y(x) + 20, d.from(small, tall));
  }).flat();
};
export const stars = (seed: number, n: number, low: number): Ink => {
  const d = dice(seed);
  return times(n, () => oval(d.from(0, W), d.from(0, low), d.from(1.5, 5))).flat();
};
export const cloud = (x: number, y: number, s: number): Ink =>
  put(
    [
      ...oval(0, 0, 90, 34),
      ...oval(-46, -20, 44, 34),
      ...oval(18, -38, 56, 46),
      ...oval(80, -12, 44, 28),
    ],
    { x, y, size: s },
  );
export const peak = (x: number, y: number, w: number, tall: number): Ink =>
  poly(
    [x - w, y],
    [x - w * 0.42, y - tall * 0.52],
    [x - w * 0.3, y - tall * 0.5],
    [x, y - tall],
    [x + w * 0.34, y - tall * 0.6],
    [x + w * 0.44, y - tall * 0.62],
    [x + w, y],
  );
export const cap = (x: number, y: number, w: number, tall: number): Ink =>
  poly(
    [x, y - tall],
    [x + w * 0.2, y - tall * 0.766],
    [x + w * 0.1, y - tall * 0.7],
    [x + w * 0.02, y - tall * 0.78],
    [x - w * 0.1, y - tall * 0.68],
    [x - w * 0.17, y - tall * 0.717],
  );
export const town = (
  seed: number,
  base: number,
  low: number,
  high: number,
  wide: number,
): [Ink, Ink] => {
  const d = dice(seed);
  const [walls, windows]: [Ink, Ink] = [[], []];
  for (let x = -20; x < W; ) {
    const [w, tall] = [d.from(wide * 0.7, wide * 1.4), d.from(low, high)];
    walls.push(...box(x, base - tall, w + 2, tall + 400));
    if (d.next() < 0.3) walls.push(...box(x + w * 0.45, base - tall - 60, 6, 62));
    if (d.next() < 0.3) walls.push(...box(x + w * 0.2, base - tall - 24, w * 0.4, 26));
    for (let wy = base - tall + 26; wy < base + 200; wy += 38)
      for (let wx = x + 16; wx < x + w - 20; wx += 30)
        if (d.next() < 0.45) windows.push(...box(wx, wy, 13, 19));
    x += w;
  }
  return [walls, windows];
};
export const cactus = (x: number, y: number, s: number): Ink =>
  put(
    [
      ...stroke(
        [
          [0, 0],
          [0, -110],
          [0, -230],
        ],
        44,
      ),
      ...stroke(
        [
          [0, -90],
          [66, -96],
          [72, -170],
        ],
        28,
      ),
      ...stroke(
        [
          [0, -120],
          [-60, -126],
          [-66, -205],
        ],
        28,
      ),
    ],
    { x, y, size: s },
  );
export const fish = (x: number, y: number, s: number, flip = false): Ink =>
  put(
    [
      ...round(
        [
          [-60, 0],
          [0, -30],
          [62, 0],
          [0, 30],
        ],
        4.6,
      ),
      ...poly([-48, 0], [-96, -30], [-84, 0], [-96, 30]),
    ],
    { x, y, size: s, turn: flip ? 180 : 0 },
  );
export const weed = (x: number, tall: number, k: number): Ink =>
  stroke(
    times(8, (i): Pt => [x + Math.sin(i * 1.1 + k) * 22, 1010 - (tall * i) / 7]),
    (t) => 26 * (1 - t) + 5,
  );

export const scene = (name: string, tags: string, paint: Paint, w = W, h = H): Art => ({
  name,
  tags,
  use: "background scene",
  w,
  h,
  paint,
});
