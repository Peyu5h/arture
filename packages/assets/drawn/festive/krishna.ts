import { bow, box, oval, type Pt, poly, put, round, stroke, times } from "../pen.ts";
import { both, leaf, type Paint, rod } from "./leaf.ts";

const at = (half: Pt[], tight = 6) => round(both(half, 500), tight);

// a peacock feather standing on its quill, 700 by 1500
export const feather = (): Paint => {
  const quill = bow([350, 300], [330, 1490], -0.08, 40);
  const barbs = (from: number, every: number, long: number, side: number) =>
    quill.slice(from).flatMap(({ p, t }, i) =>
      i % every
        ? []
        : put(
            stroke(
              bow([0, 0], [side * long * (1 - t * 0.75), -150 * (1 - t * 0.5)], side * 0.18, 8).map(
                (b) => b.p,
              ),
              (k) => 15 * (1 - k) + 2,
            ),
            { x: p[0], y: p[1] },
          ),
    );
  return [
    ["#1f7a4d", [...barbs(4, 1, 290, -1), ...barbs(4, 1, 290, 1)]],
    ["#8fbf3f", [...barbs(5, 3, 250, -1), ...barbs(5, 3, 250, 1)]],
    ["#0f5f56", put(leaf(620, 440, 0.45, 0.5), { x: 350, y: 640 })],
    ["#7fb53c", put(leaf(540, 360, 0.45, 0.5), { x: 350, y: 606 })],
    ["#c98a2b", put(leaf(450, 290, 0.4, 0.5), { x: 350, y: 570 })],
    ["#12a5b8", put(leaf(350, 226, 0.3, 0.5), { x: 350, y: 530 })],
    [
      "#1b2a78",
      round(
        both(
          [
            [350, 260],
            [300, 250],
            [262, 330],
            [290, 440],
            [350, 480],
          ],
          350,
        ),
      ),
    ],
    [
      "#f1e2b0",
      stroke(
        quill.slice(8).map((q) => q.p),
        (t) => 10 * (1 - t) + 4,
      ),
    ],
  ];
};

// a bamboo flute with tassels, 1400 by 420
export const flute = (): Paint => [
  ["#b9782a>#8a4f14", box(40, 60, 1320, 74)],
  ["#e9b55c", box(40, 72, 1320, 16)],
  [
    "#3d1d08",
    [320, 520, 620, 720, 820, 920, 1020].flatMap((x, i) => oval(x, 98, i ? 15 : 22, i ? 13 : 16)),
  ],
  ["#c8213f", [110, 200, 1150, 1240].flatMap((x) => box(x, 54, 38, 86))],
  ["#ffcf5a", [126, 216, 1166, 1256].flatMap((x) => box(x, 54, 7, 86))],
  [
    "#c8213f",
    [1180, 1250].flatMap((x, i) => [
      ...stroke(
        [
          [x, 130],
          [x + 8, 200],
          [x, 240 + i * 40],
        ],
        7,
      ),
      ...poly(
        [x - 20, 240 + i * 40],
        [x + 20, 240 + i * 40],
        [x + 30, 370 + i * 40],
        [x - 30, 370 + i * 40],
      ),
    ]),
  ],
  ["#ffcf5a", [1180, 1250].flatMap((x, i) => oval(x, 240 + i * 40, 22))],
];

// a clay pot of butter hung on a rope, 1000 by 1200
export const matki = (
  [clay, shade, light]: string[] = ["#c65a2a", "#8c3513", "#ffcf7a"],
): Paint => [
  [
    "#d9b98a",
    [
      ...rod([500, 0], [500, 230], 16),
      ...rod([500, 220], [310, 420], 12),
      ...rod([500, 220], [690, 420], 12),
    ],
  ],
  [
    "#fffdf4",
    at([
      [500, 330],
      [400, 344],
      [330, 400],
      [330, 470],
      [500, 480],
    ]),
  ],
  [
    shade!,
    at(
      [
        [500, 400],
        [330, 402],
        [270, 430],
        [300, 480],
        [500, 490],
      ],
      8,
    ),
  ],
  [
    clay!,
    at([
      [500, 470],
      [330, 474],
      [180, 570],
      [110, 740],
      [160, 930],
      [320, 1060],
      [500, 1090],
    ]),
  ],
  [
    "#fffdf4",
    [
      ...put(leaf(210, 90, 0.1), { x: 360, y: 440, turn: 180 }),
      ...put(leaf(320, 84, 0.1), { x: 640, y: 440, turn: 180 }),
      ...put(leaf(150, 76, 0.1), { x: 560, y: 440, turn: 180 }),
    ],
  ],
  [
    light!,
    [
      ...times(11, (i) => put(leaf(72, 40, 0.8), { x: 150 + i * 70, y: 820 })).flat(),
      ...times(10, (i) => oval(185 + i * 70, 712, 11)).flat(),
    ],
  ],
  ["#0f7173", times(11, (i) => put(leaf(38, 18, 0.8), { x: 150 + i * 70, y: 806 })).flat()],
  [light!, [...box(140, 850, 720, 10), ...box(150, 730, 700, 8)]],
];
