import {
  bow,
  box,
  hole,
  type Ink,
  oval,
  type Pt,
  poly,
  put,
  round,
  stroke,
  times,
} from "../pen.ts";
import { beads, both, leaf, type Paint, rod, wheel } from "./leaf.ts";

export const TRICOLOUR = ["#ff8a1f", "#ffffff", "#138a3c", "#122c7c"];

// a wheel of 24 spokes, r wide round x, y
export const spokes = (x: number, y: number, r: number): Ink => [
  ...oval(x, y, r),
  ...hole(oval(x, y, r * 0.88)),
  ...wheel(
    24,
    poly([0, -r * 0.16], [-r * 0.035, -r * 0.55], [0, -r * 0.9], [r * 0.035, -r * 0.55]),
    { x, y },
  ),
  ...beads(24, r * 0.83, r * 0.035, { x, y, from: 7.5 }),
  ...oval(x, y, r * 0.17),
];
// three bands of colour flying across, 1600 by 700
export const ribbon = ([a, b, c]: string[] = TRICOLOUR): Paint => {
  const band = (off: number): Ink => {
    const edge = (y: number) =>
      times(25, (i): Pt => {
        const t = i / 24;
        return [
          t * 1600,
          300 + y + Math.sin(t * Math.PI * 1.7 + 0.5) * 150 * (1 - t * 0.2) - t * 90,
        ];
      });
    return round([...edge(off), ...edge(off + 92).reverse()], 6);
  };
  return [
    [a!, band(0)],
    [b!, band(90)],
    [c!, band(180)],
  ];
};
// rough strokes of a wide brush, 1400 by 620
export const brush = (c: string[] = TRICOLOUR): Paint =>
  c.slice(0, 3).map((fill, k) => [
    fill,
    times(7, (i) => {
      const y = 40 + k * 200 + i * 25;
      const [from, to] = [30 + ((i * 53 + k * 31) % 110), 1370 - ((i * 71 + k * 47) % 190)];
      return stroke(
        [
          [from, y + 14],
          [420, y - 6],
          [860, y + 8],
          [to, y - 10],
        ],
        (t) => 31 * (0.45 + 0.55 * Math.sin(Math.PI * Math.min(1, t * 1.1 + 0.05))),
      );
    }).flat(),
  ]);
// a dove flying to the left, 1000 by 760
export const dove = (c = "#ffffff", shade = "#dfe7f2"): Paint => [
  [
    shade,
    round([
      [520, 380],
      [600, 200],
      [760, 70],
      [900, 30],
      [860, 190],
      [760, 330],
      [640, 430],
    ]),
  ],
  [
    c,
    round([
      [90, 330],
      [150, 270],
      [240, 270],
      [330, 340],
      [500, 360],
      [680, 430],
      [860, 560],
      [960, 640],
      [820, 640],
      [700, 620],
      [560, 640],
      [400, 610],
      [270, 520],
      [190, 400],
      [130, 370],
    ]),
  ],
  [
    c,
    round([
      [330, 360],
      [360, 200],
      [440, 80],
      [520, 20],
      [560, 130],
      [570, 280],
      [540, 420],
      [420, 460],
    ]),
  ],
  [
    shade,
    [0, 1, 2].flatMap((i) =>
      stroke(
        [
          [400 + i * 42, 170 + i * 40],
          [430 + i * 36, 290 + i * 24],
          [450 + i * 30, 400],
        ],
        (t) => 9 * Math.sin(Math.PI * t) + 1,
      ),
    ),
  ],
  ["#f08a24", poly([92, 318], [20, 352], [104, 352])],
  ["#1d2433", oval(160, 312, 12)],
  [
    "#3f8f3a",
    [
      ...rod([30, 350], [10, 470], 8, true),
      ...[
        [26, 390, -70],
        [20, 420, 70],
        [16, 450, -60],
        [12, 470, 180],
      ].flatMap(([x, y, turn]) => put(leaf(64, 26, 0.8), { x: x!, y: y!, turn: turn! })),
    ],
  ],
];
// a great stone gate, 1000 by 1000
export const gate = (c = "#c98b4e", shade = "#9c6230"): Paint => [
  [c, [...box(140, 250, 720, 750)]],
  [
    shade,
    [
      ...box(110, 232, 780, 34),
      ...box(140, 360, 720, 14),
      ...box(170, 150, 660, 84),
      ...box(200, 120, 600, 30),
      ...box(90, 980, 820, 20),
    ],
  ],
  [
    c,
    [
      ...box(190, 160, 620, 64),
      ...box(330, 70, 340, 52),
      ...round(
        both(
          [
            [500, 20],
            [430, 30],
            [400, 70],
            [500, 72],
          ],
          500,
        ),
        7,
      ),
    ],
  ],
  [
    "#00000055",
    poly(
      [330, 1000],
      [330, 560],
      [350, 480],
      [400, 410],
      [500, 380],
      [600, 410],
      [650, 480],
      [670, 560],
      [670, 1000],
    ),
  ],
  [shade, [...box(180, 440, 90, 480), ...box(730, 440, 90, 480)]],
  [
    "#00000040",
    [
      ...box(200, 470, 50, 110),
      ...box(750, 470, 50, 110),
      ...box(200, 620, 50, 280),
      ...box(750, 620, 50, 280),
    ],
  ],
];
// balloons let go, in any three colours. 900 by 1100
export const balloons = (c: string[] = TRICOLOUR): Paint =>
  [
    [220, 260, 120],
    [470, 180, 130],
    [710, 290, 115],
    [340, 470, 120],
    [600, 500, 125],
  ].flatMap(
    ([x, y, r], i): Paint => [
      [
        "#7b869c",
        stroke(
          bow([x!, y! + r! * 1.2], [460, 1080], i % 2 ? 0.08 : -0.08).map((b) => b.p),
          4,
        ),
      ],
      [
        c[i % 3]!,
        [
          ...round(
            both(
              [
                [x!, y! - r! * 1.12],
                [x! - r!, y! - r! * 0.25],
                [x! - r! * 0.55, y! + r! * 0.8],
                [x!, y! + r! * 1.16],
              ],
              x!,
            ),
            5.2,
          ),
          ...poly(
            [x!, y! + r! * 1.08],
            [x! + r! * 0.13, y! + r! * 1.3],
            [x! - r! * 0.13, y! + r! * 1.3],
          ),
        ],
      ],
      [
        "#ffffff77",
        put(oval(0, 0, r! * 0.12, r! * 0.3), { x: x! - r! * 0.48, y: y! - r! * 0.45, turn: 28 }),
      ],
    ],
  );
