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
  soft,
  stroke,
  times,
} from "../pen.ts";
import { bloom } from "./flowers.ts";
import { both, leaf, type Paint, rod, wheel } from "./leaf.ts";

// a tall minaret on a petal base, 800 by 1500
export const minar = ([stone, shade]: string[] = ["#ffffff", "#cfd9d2"]): Paint => [
  [
    stone!,
    [
      ...round(
        both(
          [
            [400, 20],
            [388, 120],
            [344, 190],
            [352, 236],
            [400, 240],
          ],
          400,
        ),
        6,
      ),
      ...box(330, 230, 140, 40),
      ...poly([346, 270], [454, 270], [470, 620], [330, 620]),
      ...box(300, 610, 200, 34),
      ...poly([326, 640], [474, 640], [510, 1120], [290, 1120]),
      ...times(5, (i) =>
        put(leaf(330, 190, 0.8), { x: 160 + i * 120, y: 1410, turn: -26 + i * 13 }),
      ).flat(),
      ...soft(60, 1380, 680, 60, 10),
      ...soft(20, 1440, 760, 60, 10),
    ],
  ],
  [
    shade!,
    [
      ...poly([400, 270], [454, 270], [470, 620], [400, 620]),
      ...poly([400, 644], [474, 644], [504, 1110], [400, 1110]),
      ...times(4, (i) => box(322 - i * 7, 720 + i * 100, 156 + i * 14, 12)).flat(),
      ...times(5, (i) =>
        put(leaf(210, 96, 0.8), { x: 160 + i * 120, y: 1390, turn: -26 + i * 13 }),
      ).flat(),
    ],
  ],
];
// a flower as painted on trucks, 1000 by 1000
export const truckFlower = (
  [a, b, c, d]: string[] = ["#e4253a", "#ffc31f", "#0f7f5a", "#1f4fbf"],
): Paint => [
  [
    c!,
    wheel(
      8,
      [
        ...leaf(270, 130, 0.7),
        ...put(leaf(150, 66, 0.7), { x: -50, y: -60, turn: -34 }),
        ...put(leaf(150, 66, 0.7), { x: 50, y: -60, turn: 34 }),
      ],
      { x: 500, y: 500, r: 220, from: 22.5 },
    ),
  ],
  [a!, wheel(8, oval(0, -40, 92, 122), { x: 500, y: 500, r: 190 })],
  ["#ffffff", wheel(8, oval(0, -40, 62, 90), { x: 500, y: 500, r: 190 })],
  [b!, wheel(8, oval(0, -36, 42, 66), { x: 500, y: 500, r: 190 })],
  [d!, bloom(500, 500, 180, 16, 0.16)],
  ["#ffffff", bloom(500, 500, 132, 12, 0.18)],
  [a!, oval(500, 500, 84)],
  [b!, wheel(10, oval(0, 0, 13), { x: 500, y: 500, r: 54 })],
];
// a raised hand with henna, 760 by 1100
export const hennaHand = ([skin, henna]: string[] = ["#e8b48a", "#8c2b16"]): Paint => [
  [
    skin!,
    [
      ...round(
        [
          [240, 560],
          [560, 560],
          [590, 760],
          [540, 900],
          [520, 1100],
          [280, 1100],
          [262, 900],
          [214, 760],
        ],
        6,
      ),
      ...rod([276, 620], [236, 250], 82, true),
      ...rod([354, 600], [344, 170], 84, true),
      ...rod([440, 600], [456, 190], 84, true),
      ...rod([524, 630], [566, 290], 76, true),
      ...stroke(
        [
          [560, 840],
          [640, 760],
          [690, 640],
          [700, 560],
        ],
        (t) => 100 - 34 * t,
      ),
      ...oval(700, 556, 33),
    ],
  ],
  [
    henna!,
    [
      ...wheel(12, leaf(58, 30, 0.7), { x: 400, y: 760, r: 62 }),
      ...oval(400, 760, 30),
      ...hole(oval(400, 760, 18)),
      ...wheel(24, oval(0, 0, 6), { x: 400, y: 760, r: 136 }),
      ...[
        [236, 250, 74],
        [344, 170, 78],
        [456, 190, 78],
        [566, 290, 70],
      ].flatMap(([x, y, w]) => put(soft(-w! / 2, -w! / 2, w!, 72, w! / 2), { x: x!, y: y! })),
      ...[
        [246, 340],
        [258, 420],
        [346, 280],
        [349, 360],
        [352, 440],
        [452, 300],
        [448, 380],
        [444, 460],
        [556, 380],
        [546, 450],
      ].flatMap(([x, y]) => bloom(x!, y!, 19, 6, 0.26)),
      ...box(276, 960, 248, 16),
      ...box(278, 1060, 244, 16),
      ...times(7, (i) =>
        put(poly([0, -28], [15, 0], [0, 28], [-15, 0]), { x: 298 + i * 34, y: 1018 }),
      ).flat(),
    ],
  ],
];
// a white water lily on its leaf, 1100 by 700
export const waterLily = (
  [petal, pad, heart]: string[] = ["#ffffff", "#1f7a4a", "#ffc93c"],
): Paint => [
  [pad!, [...oval(550, 560, 540, 130), ...hole(poly([550, 560], [1010, 640], [860, 670]))]],
  ["#d9ecdf", wheel(13, leaf(360, 104, 0.6), { x: 550, y: 560, r: 30, from: -84, over: 168 })],
  [petal!, wheel(9, leaf(390, 118, 0.6), { x: 550, y: 570, r: 20, from: -62, over: 124 })],
  ["#eaf5ee", wheel(5, leaf(300, 104, 0.6), { x: 550, y: 576, r: 20, from: -34, over: 68 })],
  [
    heart!,
    wheel(9, [...rod([0, 0], [0, -96], 8), ...oval(0, -100, 11, 15)], {
      x: 550,
      y: 560,
      r: 0,
      from: -36,
      over: 72,
    }),
  ],
];
// an eight sided paper lantern with four small ones and streamers, 1000 by 1300
export const vesakLantern = ([a, b, c]: string[] = ["#ffb52e", "#e4253a", "#fff3d6"]): Paint => {
  const gem = (x: number, y: number, r: number): [Ink, Ink, Ink] => [
    poly(
      [x - r * 0.42, y - r],
      [x + r * 0.42, y - r],
      [x + r, y - r * 0.42],
      [x + r, y + r * 0.42],
      [x + r * 0.42, y + r],
      [x - r * 0.42, y + r],
      [x - r, y + r * 0.42],
      [x - r, y - r * 0.42],
    ),
    [
      ...poly([x - r * 0.42, y - r], [x - r * 0.42, y - r * 0.42], [x - r, y - r * 0.42]),
      ...poly([x + r * 0.42, y - r], [x + r, y - r * 0.42], [x + r * 0.42, y - r * 0.42]),
      ...poly([x - r, y + r * 0.42], [x - r * 0.42, y + r * 0.42], [x - r * 0.42, y + r]),
      ...poly([x + r * 0.42, y + r * 0.42], [x + r, y + r * 0.42], [x + r * 0.42, y + r]),
    ],
    box(x - r * 0.34, y - r * 0.34, r * 0.68, r * 0.68),
  ];
  const all = [gem(500, 430, 270), gem(150, 430, 96), gem(850, 430, 96), gem(500, 108, 70)];
  return [
    ["#8a5a2b", [...box(496, 0, 8, 60), ...rod([240, 430], [760, 430], 8)]],
    [
      b!,
      [
        ...times(7, (i) =>
          round(
            [
              [300 + i * 62, 690],
              [338 + i * 62, 690],
              [346 + i * 62, 1080 + (i % 2) * 90],
              [318 + i * 62, 1130 + (i % 2) * 90],
              [292 + i * 62, 1080 + (i % 2) * 90],
            ],
            9,
          ),
        ).flat(),
        ...[150, 850].flatMap((x) =>
          times(3, (i) => box(x - 40 + i * 30, 520, 18, 260 - Math.abs(i - 1) * 40)).flat(),
        ),
      ],
    ],
    [a!, all.flatMap(([g]) => g)],
    [b!, all.flatMap(([, g]) => g)],
    [c!, all.flatMap(([, , g]) => g)],
  ];
};
// rice cooked in a woven palm leaf, 800 by 1100
export const ketupat = ([a, b, c]: string[] = ["#7fb83a", "#4f8f22", "#c6e27a"]): Paint => {
  const at = (i: number, j: number): Pt => [400 + (i - j) * 62, 250 + (i + j) * 62];
  const cell = (i: number, j: number) =>
    poly(at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j + 1));
  const all = times(25, (k): [number, number] => [k % 5, Math.floor(k / 5)]);
  return [
    [
      b!,
      [
        ...stroke(
          bow([400, 256], [470, 20], 0.16).map((p) => p.p),
          15,
        ),
        ...stroke(
          [
            [400, 870],
            [330, 960],
            [250, 1080],
          ],
          (t) => 30 - 20 * t,
        ),
        ...stroke(
          [
            [400, 870],
            [480, 980],
            [500, 1090],
          ],
          (t) => 30 - 20 * t,
        ),
      ],
    ],
    [a!, all.filter(([i, j]) => (i + j) % 2 === 0).flatMap(([i, j]) => cell(i, j))],
    [c!, all.filter(([i, j]) => (i + j) % 2 === 1).flatMap(([i, j]) => cell(i, j))],
    [b!, times(6, (i) => [...rod(at(i, 0), at(i, 5), 5), ...rod(at(0, i), at(5, i), 5)]).flat()],
  ];
};
