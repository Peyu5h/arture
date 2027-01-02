import { bow, box, type Ink, oval, poly, put, round, stroke, times } from "../pen.ts";
import { bloom } from "./flowers.ts";
import { both, leaf, type Paint, rod } from "./leaf.ts";

// a pot boiling over, 1000 by 1000
export const pongal = (
  [clay, shade, light]: string[] = ["#c65a2a", "#8c3513", "#ffe2a8"],
): Paint => [
  [
    "#3f8f3a",
    [
      [-50, 300],
      [-26, 340],
      [50, 300],
      [26, 340],
    ].flatMap(([turn, len]) =>
      put(leaf(len!, 90, 0.95), { x: 500 + turn! * 2, y: 330, turn: turn! }),
    ),
  ],
  [
    "#fffdf4",
    round([
      [240, 360],
      [220, 260],
      [300, 190],
      [380, 200],
      [440, 140],
      [550, 140],
      [610, 200],
      [710, 190],
      [780, 270],
      [760, 360],
      [720, 420],
      [700, 560],
      [660, 590],
      [630, 520],
      [600, 420],
      [420, 420],
      [390, 640],
      [340, 660],
      [310, 560],
      [290, 430],
    ]),
  ],
  [
    shade!,
    round(
      both(
        [
          [500, 360],
          [300, 362],
          [240, 392],
          [300, 430],
          [500, 436],
        ],
        500,
      ),
      8,
    ),
  ],
  [
    clay!,
    round(
      both(
        [
          [500, 420],
          [300, 424],
          [130, 560],
          [90, 720],
          [180, 900],
          [360, 980],
          [500, 990],
        ],
        500,
      ),
    ),
  ],
  [
    "#fffdf4",
    [
      ...put(leaf(240, 86, 0.1), { x: 340, y: 400, turn: 180 }),
      ...put(leaf(160, 74, 0.1), { x: 650, y: 400, turn: 180 }),
    ],
  ],
  [
    light!,
    [
      ...times(13, (i) =>
        poly([110 + i * 60, 760], [140 + i * 60, 710], [170 + i * 60, 760]),
      ).flat(),
      ...box(106, 772, 788, 10),
      ...times(13, (i) => oval(140 + i * 60, 812, 9)).flat(),
    ],
  ],
  ["#c8213f", bloom(500, 600, 62, 10)],
  [light!, oval(500, 600, 24)],
];
// a cane with its leaves, 500 by 1600
export const cane = (): Paint => [
  ["#7d2f5c", rod([250, 420], [250, 1600], 60)],
  [
    "#c58aa9",
    [
      ...times(9, (i) => box(216, 500 + i * 125, 68, 12)).flat(),
      ...rod([234, 420], [234, 1600], 8),
    ],
  ],
  [
    "#3f8f3a",
    (
      [
        [-58, 470, 0.25],
        [54, 480, -0.25],
        [-30, 560, 0.18],
        [28, 560, -0.18],
        [-88, 380, 0.3],
        [84, 380, -0.3],
      ] as const
    ).flatMap(([turn, len, bend]) =>
      put(
        stroke(
          bow([0, 0], [0, -len], bend).map((b) => b.p),
          (t) => 44 * (1 - t) ** 0.8 + 2,
        ),
        { x: 250, y: 450, turn },
      ),
    ),
  ],
];
// ears of wheat tied in a sheaf, 1000 by 1200
export const sheaf = (
  [stem, grain, light]: string[] = ["#b9770f", "#d98f17", "#ffcf5a"],
): Paint => {
  const ears = [-44, -32, -21, -10, 0, 10, 21, 32, 44].map((turn, i) => ({
    turn,
    len: 900 - Math.abs(turn) * 4 - (i % 2) * 70,
  }));
  const ear = (pick: number): Ink =>
    ears.flatMap(({ turn, len }) =>
      put(
        times(8, (k) =>
          k % 2 === pick
            ? [-1, 1].flatMap((s) =>
                put(leaf(74, 30, 0.8), { x: s * 9, y: -len + k * 38, turn: s * 24 }),
              )
            : [],
        ).flat(),
        { x: 500, y: 1000, turn },
      ),
    );
  return [
    [
      stem!,
      ears.flatMap(({ turn, len }) => [
        ...put(rod([0, 150], [0, -len], 11), { x: 500, y: 1000, turn }),
        ...put(rod([0, 0], [0, 170], 11), { x: 500, y: 1000, turn: -turn * 0.7 }),
      ]),
    ],
    [grain!, ear(0)],
    [light!, ear(1)],
    [
      "#c8213f",
      round([
        [400, 950],
        [500, 930],
        [600, 950],
        [604, 1010],
        [500, 1030],
        [396, 1010],
      ]),
    ],
  ];
};
// a raised cloth, pot and garland on a pole, for the marathi new year. 600 by 1700
export const gudi = ([silk, trim]: string[] = ["#c8213f", "#ffc02e"]): Paint => [
  ["#b9782a", box(290, 220, 20, 1480)],
  [
    "#3f8f3a",
    [-70, -35, 35, 70].flatMap((turn) => put(leaf(230, 66, 0.9), { x: 300, y: 330, turn })),
  ],
  [
    silk!,
    round(
      [
        [300, 330],
        [440, 360],
        [480, 560],
        [450, 760],
        [500, 960],
        [400, 930],
        [340, 990],
        [270, 930],
        [180, 980],
        [120, 920],
        [160, 720],
        [130, 540],
        [170, 360],
      ],
      7,
    ),
  ],
  [
    trim!,
    [
      ...round(
        [
          [120, 900],
          [180, 950],
          [270, 900],
          [340, 960],
          [400, 900],
          [498, 930],
          [504, 970],
          [400, 940],
          [340, 1000],
          [270, 940],
          [180, 990],
          [112, 940],
        ],
        7,
      ),
      ...[
        [230, 480],
        [330, 560],
        [250, 680],
        [370, 740],
        [240, 820],
      ].flatMap(([x, y]) => bloom(x!, y!, 20, 6, 0.3)),
    ],
  ],
  [
    "#00000022",
    [
      stroke(
        [
          [230, 380],
          [220, 620],
          [250, 900],
        ],
        (t) => 12 * Math.sin(Math.PI * t) + 1,
      ),
      stroke(
        [
          [370, 380],
          [400, 620],
          [370, 900],
        ],
        (t) => 12 * Math.sin(Math.PI * t) + 1,
      ),
    ].flat(),
  ],
  [
    "#dd9a2f",
    round(
      both(
        [
          [300, 90],
          [250, 110],
          [180, 200],
          [190, 280],
          [240, 320],
          [216, 350],
          [300, 360],
        ],
        300,
      ),
    ),
  ],
  [
    "#ffe08f",
    stroke(
      [
        [230, 160],
        [212, 220],
        [232, 280],
      ],
      (t) => 18 * Math.sin(Math.PI * t) + 1,
    ),
  ],
  [
    "#f07c12",
    times(13, (i): Ink => {
      const a = (i / 12) * Math.PI;
      return bloom(300 - Math.cos(a) * 110, 370 + Math.sin(a) * 190, 20, 8);
    }).flat(),
  ],
];
export const fields = (w: number, h: number, c: string[]): Paint =>
  c.map((fill, i) => [
    fill,
    round(
      [
        [-40, h],
        [-40, (i * h) / c.length + 60],
        [w * 0.3, (i * h) / c.length - 10 + ((i * 53) % 60)],
        [w * 0.7, (i * h) / c.length + 50 - ((i * 37) % 50)],
        [w + 40, (i * h) / c.length],
        [w + 40, h],
      ],
      7,
    ),
  ]);
