import { bow, box, type Ink, oval, poly, put, round, stroke, times } from "../pen.ts";
import { both, leaf, type Paint, rod, wheel } from "./leaf.ts";
import { star } from "./moon.ts";

// a fir hung with baubles, 1000 by 1300
export const tree = (
  [dark, mid, light]: string[] = ["#0f5b46", "#187a5c", "#ffd35c"],
  baubles: string[] = ["#e4344a", "#ffd35c", "#fff6e4"],
): Paint => {
  const tier = (top: number, w: number, h: number): Ink =>
    round(
      both(
        [
          [500, top],
          [500 - w * 0.28, top + h * 0.5],
          [500 - w, top + h],
          [500 - w * 0.62, top + h * 1.07],
          [500 - w * 0.3, top + h * 0.99],
          [500, top + h * 1.09],
        ],
        500,
      ),
      9,
    );
  return [
    ["#7a4319", box(446, 1120, 108, 150)],
    [dark!, tier(660, 440, 470)],
    [mid!, tier(420, 350, 420)],
    [dark!, tier(230, 265, 350)],
    [mid!, tier(90, 180, 270)],
    [
      light!,
      [
        [330, 360, 680],
        [270, 540, 720],
        [190, 790, 800],
      ].flatMap(([l, y, r]) =>
        stroke(
          bow([l! - 20, y!], [r!, y! - 40], -0.16).map((b) => b.p),
          9,
        ),
      ),
    ],
    ...baubles.map((c, k): [string, Ink] => [
      c,
      [
        [420, 300],
        [590, 340],
        [350, 520],
        [520, 480],
        [660, 560],
        [280, 760],
        [450, 720],
        [620, 780],
        [740, 800],
        [200, 1020],
        [390, 980],
        [560, 1010],
        [720, 980],
        [820, 1060],
      ]
        .filter((_, i) => i % 3 === k)
        .flatMap(([x, y]) => oval(x!, y!, 27)),
    ]),
    [light!, star(500, 90, 88)],
  ];
};
// a glass ball on a thread, 600 by 900
export const bauble = (
  [glass, band, metal]: string[] = ["#c8213f", "#ffe6b0", "#d9a13a"],
): Paint => [
  [metal!, [...box(297, 0, 6, 210), ...box(250, 210, 100, 66)]],
  [glass!, oval(300, 530, 270)],
  [
    band!,
    [
      ...times(12, (i) =>
        put(leaf(88, 46, 0.8), { x: 62 + i * 43.5, y: 572 + Math.sin((i / 11) * Math.PI) * 30 }),
      ).flat(),
      ...stroke(
        bow([42, 590], [558, 590], -0.12).map((b) => b.p),
        10,
      ),
      ...stroke(
        bow([42, 466], [558, 466], -0.12).map((b) => b.p),
        10,
      ),
    ],
  ],
  ["#ffffff66", put(oval(0, 0, 26, 76), { x: 150, y: 400, turn: 32 })],
];
// two bells under leaves and berries, 1000 by 900
export const bells = ([metal, shade]: string[] = ["#e9ac34", "#a9680f"]): Paint => {
  const one = (x: number, turn: number): Paint => [
    [shade!, put(oval(0, 520, 44), { x, y: 190, turn })],
    [
      metal!,
      put(
        round(
          both(
            [
              [0, 0],
              [-60, 16],
              [-110, 110],
              [-140, 290],
              [-210, 440],
              [0, 470],
            ],
            0,
          ),
        ),
        { x, y: 190, turn },
      ),
    ],
    [
      shade!,
      put(
        round(
          both(
            [
              [0, 420],
              [-200, 420],
              [-240, 458],
              [-200, 496],
              [0, 500],
            ],
            0,
          ),
        ),
        { x, y: 190, turn },
      ),
    ],
    [
      "#ffffff66",
      put(
        stroke(
          [
            [-70, 120],
            [-96, 240],
            [-130, 370],
          ],
          (t) => 24 * Math.sin(Math.PI * t) + 2,
        ),
        { x, y: 190, turn },
      ),
    ],
  ];
  const holly = (x: number, turn: number): Ink =>
    put(
      round(
        [
          [0, 0],
          [-40, -50],
          [-76, -64],
          [-58, -120],
          [-88, -160],
          [-50, -200],
          [-50, -250],
          [0, -300],
          [50, -250],
          [50, -200],
          [88, -160],
          [58, -120],
          [76, -64],
          [40, -50],
        ],
        9,
      ),
      { x, y: 200, turn },
    );
  return [
    ...one(390, 20),
    ...one(610, -20),
    ["#187a5c", [...holly(470, -76), ...holly(530, 76)]],
    ["#0f5b46", [...holly(480, -30), ...holly(520, 30)]],
    [
      "#d0222e",
      [
        [500, 190],
        [448, 214],
        [552, 214],
      ].flatMap(([x, y]) => oval(x!, y!, 36)),
    ],
  ];
};
export const flake = (x: number, y: number, r: number): Ink =>
  wheel(
    6,
    [
      ...rod([0, 0], [0, -r], r * 0.07),
      ...[0.45, 0.72].flatMap((k) =>
        [-1, 1].flatMap((s) => rod([0, -r * k], [s * r * 0.24, -r * (k + 0.2)], r * 0.06)),
      ),
    ],
    { x, y },
  );
// a star made of folded paper, 1000 square, as it is hung outside houses
export const paperStar = ([a, b, c]: string[] = ["#e4344a", "#a3122f", "#ffd98a"]): Paint => {
  const half = (s: 1 | -1): Ink =>
    wheel(5, poly([0, 0], [0, -480], [s * 108, -148]), { x: 500, y: 510 });
  return [
    [a!, half(-1)],
    [b!, half(1)],
    [c!, [...wheel(5, leaf(140, 44, 0.9), { x: 500, y: 510, r: 150 }), ...oval(500, 510, 34)]],
  ];
};
