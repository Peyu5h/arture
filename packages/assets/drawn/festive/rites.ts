import { bow, box, oval, type Pt, poly, put, round, stroke, times } from "../pen.ts";
import { bloom } from "./flowers.ts";
import { beads, both, leaf, type Paint, rod, wheel } from "./leaf.ts";

const _at = (half: Pt[], tight = 6) => round(both(half, 500), tight);

// a brass bell on a chain, 700 by 1000
export const bell = (
  [metal, shade, light]: string[] = ["#e3a02f", "#99560f", "#ffe08f"],
): Paint => {
  const mid = (half: Pt[], k = 6) => round(both(half, 350), k);
  return [
    [
      shade!,
      times(5, (i) => [
        ...oval(350, 30 + i * 50, 20, 28),
        ...oval(350, 30 + i * 50, 9, 16).map((o) => o),
      ]).flat(),
    ],
    [shade!, oval(350, 880, 58)],
    [
      metal!,
      mid([
        [350, 250],
        [290, 256],
        [240, 320],
        [200, 480],
        [170, 660],
        [70, 800],
        [350, 830],
      ]),
    ],
    [
      shade!,
      mid([
        [350, 770],
        [110, 770],
        [50, 810],
        [110, 850],
        [350, 856],
      ]),
    ],
    [
      light!,
      [
        ...stroke(
          [
            [278, 360],
            [246, 500],
            [226, 660],
          ],
          (t) => 26 * Math.sin(Math.PI * t) + 2,
        ),
        ...times(9, (i) => oval(150 + i * 50, 812, 10)).flat(),
      ],
    ],
    [shade!, [...box(214, 600, 272, 12), ...box(232, 470, 236, 10)]],
  ];
};

// trident with a drum tied to it, 600 by 1500
export const trishul = ([metal, shade]: string[] = ["#f2f4f8", "#9fb0c8"]): Paint => [
  [shade!, box(284, 420, 32, 1060)],
  [metal!, box(284, 420, 14, 1060)],
  [
    metal!,
    [
      ...put(leaf(430, 92, 1), { x: 300, y: 440 }),
      ...[-1, 1].flatMap((s) =>
        stroke(
          [
            [300, 450],
            [300 + s * 130, 420],
            [300 + s * 196, 300],
            [300 + s * 180, 150],
            [300 + s * 150, 60],
          ],
          (t) => 52 * (1 - t) ** 0.8 + 3,
        ),
      ),
    ],
  ],
  [shade!, [...put(leaf(400, 12, 1), { x: 300, y: 430 }), ...box(236, 440, 128, 34)]],
  ["#8c3513", [...poly([190, 560], [410, 560], [318, 660], [410, 760], [190, 760], [282, 660])]],
  ["#f3dfb8", [...oval(300, 560, 112, 26), ...oval(300, 760, 112, 26)]],
  [
    "#d0222e",
    [
      ...box(276, 644, 48, 32),
      ...stroke(
        [
          [320, 660],
          [430, 700],
          [440, 820],
        ],
        9,
      ),
      ...oval(440, 830, 17),
    ],
  ],
];

// a thread for a wrist, 1400 by 800
export const rakhi = (
  [a, b, c, d]: string[] = ["#d0163f", "#ffb627", "#0c7c7c", "#fff3d6"],
): Paint => [
  [
    b!,
    [
      ...stroke(
        bow([0, 470], [700, 400], 0.1).map((q) => q.p),
        20,
      ),
      ...stroke(
        bow([700, 400], [1400, 330], 0.1).map((q) => q.p),
        20,
      ),
    ],
  ],
  [
    a!,
    [70, 190, 310, 1090, 1210, 1330].flatMap((x, i) =>
      bloom(x, 460 - x * 0.082 + (i < 3 ? -8 : 8), 34, 10),
    ),
  ],
  [a!, wheel(40, leaf(110, 42, 0.95), { x: 700, y: 400, r: 250 })],
  [b!, bloom(700, 400, 288, 32, 0.07)],
  [c!, oval(700, 400, 244)],
  [d!, wheel(16, leaf(92, 56, 0.7), { x: 700, y: 400, r: 142 })],
  [a!, wheel(16, leaf(50, 24, 0.7), { x: 700, y: 400, r: 150 })],
  [b!, bloom(700, 400, 138, 20, 0.1)],
  [a!, oval(700, 400, 108)],
  [d!, wheel(8, leaf(88, 50, 0.7), { x: 700, y: 400, r: 12 })],
  [c!, oval(700, 400, 30)],
  [d!, beads(36, 224, 8, { x: 700, y: 400 })],
];

// sweets on a plate, 1100 by 760
export const modaks = (c = "#fff3d9"): Paint => {
  const one = (x: number, y: number): Paint => [
    [
      c,
      put(
        round(
          both(
            [
              [0, -210],
              [-26, -150],
              [-120, -70],
              [-134, 20],
              [-60, 62],
              [0, 66],
            ],
            0,
          ),
        ),
        { x, y },
      ),
    ],
    [
      "#e3c08a",
      [-62, -28, 28, 62].flatMap((s) =>
        put(
          stroke(
            [
              [s * 1.5, 34],
              [s * 1.2, -60],
              [s * 0.14, -176],
            ],
            (t) => 7 * (1 - t) + 2,
          ),
          { x, y },
        ),
      ),
    ],
  ];
  return [
    ...[
      [330, 420],
      [770, 420],
      [550, 330],
    ].flatMap(([x, y]) => one(x!, y!)),
    ...[
      [220, 520],
      [440, 530],
      [660, 530],
      [880, 520],
    ].flatMap(([x, y]) => one(x!, y!)),
    ["#c98324", oval(550, 590, 520, 66)],
    [
      "#ffd980",
      round([
        [40, 590],
        [200, 690],
        [550, 730],
        [900, 690],
        [1060, 590],
        [900, 640],
        [550, 656],
        [200, 640],
      ]),
    ],
  ];
};

// a bow drawn with its arrow, 1000 by 1000
export const bowArrow = ([wood, gold]: string[] = ["#b5651d", "#ffc94a"]): Paint => [
  [
    wood!,
    stroke(
      bow([180, 60], [180, 940], 0.52, 30).map((b) => b.p),
      (t) => 16 + 40 * Math.sin(Math.PI * t),
    ),
  ],
  [
    gold!,
    [0.14, 0.5, 0.86].flatMap((t) => {
      const q = bow([180, 60], [180, 940], 0.52, 100)[Math.round(t * 100)]!;
      return put(box(-34, -26, 68, 52), { x: q.p[0], y: q.p[1], turn: q.turn - 90 });
    }),
  ],
  ["#f4ead2", [...rod([180, 60], [60, 500], 5), ...rod([60, 500], [180, 940], 5)]],
  [gold!, [...box(60, 490, 800, 20), ...poly([830, 440], [985, 500], [830, 560], [862, 500])]],
  [
    "#d0222e",
    [0, 1, 2].flatMap((i) => [
      ...poly([70 + i * 44, 490], [110 + i * 44, 490], [80 + i * 44, 440], [40 + i * 44, 440]),
      ...poly([70 + i * 44, 510], [110 + i * 44, 510], [80 + i * 44, 560], [40 + i * 44, 560]),
    ]),
  ],
];
