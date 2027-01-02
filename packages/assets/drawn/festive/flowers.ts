import { bow, type Ink, type Pt, poly, put, round, spin, stroke, times } from "../pen.ts";
import { hung, leaf, move, type Paint } from "./leaf.ts";

export const ORANGE = ["#c7400f", "#f07c12", "#ffc02e"];
export const YELLOW = ["#c98a08", "#fbb917", "#ffe07a"];
export const ROSE = ["#a3122f", "#d8264a", "#ff7c8f"];

// a round flower head with n bumps
export const bloom = (x: number, y: number, r: number, n: number, deep = 0.14, from = 0): Ink =>
  round(
    times(n * 2, (i) => spin(from + (i * 180) / n, r * (i % 2 ? 1 - deep : 1 + deep * 0.3), x, y)),
    5,
  );

// marigolds, darkest petals first, one at each place
export function marigolds(at: readonly Pt[], r: number, c: string[] = ORANGE): Paint {
  const ring = (n: number, size: number): Ink =>
    at.flatMap(([x, y], i) => bloom(x, y, r * size, n, 0.2, i * 23));
  return [
    [c[0]!, ring(10, 1.02)],
    [c[1]!, ring(8, 0.72)],
    [c[2]!, ring(6, 0.38)],
  ];
}

// a doorway garland: mango leaves, looped marigolds and strings that hang down
export function toran(wide = 1600, loops = 4): Paint {
  const step = wide / loops;
  const n = Math.round(wide / 76);
  const tops = times(n, (i) =>
    put(leaf(150, 48, 0.85, 0.4), { x: (i + 0.5) * (wide / n), y: -10, turn: 180 }),
  );
  const ribs = times(n, (i) => {
    const x = (i + 0.5) * (wide / n);
    return poly([x - 2, -8], [x + 2, -8], [x, 112]);
  });
  const swags = times(loops, (i) => hung([i * step, 12], [(i + 1) * step, 12], 104, 34)).flat();
  const nails = times(loops + 1, (i) => i * step);
  return [
    ["#2f6b2c>#4f9a3b", tops.flat()],
    ["#cfe39a", ribs.flat()],
    ...marigolds(swags, 25),
    ...marigolds(
      nails.flatMap((x) => times(6, (i): Pt => [x, 40 + i * 37])),
      27,
      YELLOW,
    ),
    ...marigolds(
      nails.map((x): Pt => [x, 272]),
      38,
      ROSE,
    ),
  ];
}

// strings of flowers side by side, like a curtain
export const strings = (n: number, gap: number, long: (i: number) => number): Paint =>
  times(n, (i): Paint => {
    const spots = times(long(i), (k): Pt => [i * gap, k * 40]);
    return [
      ...marigolds(spots, 24, i % 2 ? YELLOW : ORANGE),
      ...marigolds([[i * gap, long(i) * 40 + 12]], 32, ROSE),
    ];
  }).flat();

// a lotus seen from the side, 1000 by 620, its foot at the bottom
export function lotus([deep, mid, pale]: string[] = ["#c2336b", "#ee6f9b", "#ffd0dd"]): Paint {
  const row = (n: number, over: number, len: number, wide: number, y = 560): Ink =>
    times(n, (i) => {
      const turn = n === 1 ? 0 : -over / 2 + (over * i) / (n - 1);
      return put(leaf(len * (1 - Math.abs(turn) / 420), wide, 0.75, 0.48), {
        x: 500 + turn * 1.1,
        y,
        turn,
      });
    }).flat();
  return [
    [deep!, row(7, 168, 500, 190)],
    [`${pale}>${mid}`, row(6, 128, 510, 176)],
    [mid!, row(5, 96, 500, 172)],
    [`${pale}>${mid}`, row(4, 62, 500, 168)],
    ["#ffffff>#ffc2d4", row(3, 36, 470, 160, 575)],
    [
      deep!,
      times(3, (i) =>
        put(leaf(210, 7, 0.9), { x: 480 + i * 20, y: 560, turn: -12 + i * 12 }),
      ).flat(),
    ],
  ];
}

// a banana tree for a doorway, 700 by 1500, standing at 350
export function banana(): Paint {
  const fronds: [number, number, number][] = [
    [-74, 560, 0.2],
    [70, 580, -0.2],
    [-44, 700, 0.16],
    [42, 690, -0.16],
    [-14, 760, 0.1],
    [16, 740, -0.12],
  ];
  return [
    [
      "#7fa64a>#5b7f33",
      stroke(
        [
          [350, 560],
          [346, 900],
          [350, 1500],
        ],
        (t) => 74 + t * 40,
      ),
    ],
    [
      "#a5c56a",
      stroke(
        [
          [336, 600],
          [330, 950],
          [330, 1500],
        ],
        (t) => 10 + t * 10,
      ),
    ],
    ...fronds.flatMap(([turn, len, bend], i): Paint => {
      const line = bow([0, 0], [0, -len], bend, 16);
      return move(
        [
          [
            i % 2 ? "#3f8f3a" : "#2f7a33",
            stroke(
              line.map((l) => l.p),
              (t) => 150 * Math.sin(Math.PI * Math.min(1, t * 0.9 + 0.1)) ** 0.7,
            ),
          ],
          [
            "#b9d977",
            stroke(
              line.map((l) => l.p),
              (t) => 9 * (1 - t) + 2,
            ),
          ],
        ],
        { x: 350, y: 590, turn },
      );
    }),
  ];
}
