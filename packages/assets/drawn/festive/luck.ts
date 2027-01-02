import { bow, hole, oval, type Pt, poly, round, soft, stroke, times } from "../pen.ts";
import { bloom } from "./flowers.ts";
import { both, leaf, type Paint, rod, wheel } from "./leaf.ts";

// an open paper fan, 1200 by 720
export const paperFan = ([a, b, rib]: string[] = ["#d7261e", "#fff3d6", "#5a2a1e"]): Paint => {
  const arc = (r: number, n = 17): Pt[] =>
    times(n, (i) => {
      const t = ((-80 + (160 * i) / (n - 1)) * Math.PI) / 180;
      return [600 + r * Math.sin(t), 690 - r * Math.cos(t)];
    });
  const band = (from: number, to: number) => poly(...arc(to), ...arc(from).reverse());
  return [
    [
      rib!,
      [
        ...wheel(17, rod([0, 0], [0, -300], 9), { x: 600, y: 690, r: 0, from: -80, over: 160 }),
        ...oval(600, 690, 24),
      ],
    ],
    [a!, band(280, 600)],
    [b!, band(560, 584)],
    [b!, band(300, 314)],
    [
      "#00000014",
      wheel(8, poly([0, -280], [0, -600], [118, -589], [55, -275]), {
        x: 600,
        y: 690,
        r: 0,
        from: -80,
        over: 140,
      }),
    ],
  ];
};
// a round wishing doll with one eye still to paint, 800 by 900
export const daruma = ([red, face, gold]: string[] = ["#d7261e", "#ffe7cf", "#f3b63a"]): Paint => [
  [
    red!,
    round(
      both(
        [
          [400, 20],
          [200, 70],
          [60, 260],
          [30, 520],
          [110, 760],
          [250, 880],
          [400, 890],
        ],
        400,
      ),
      6,
    ),
  ],
  [
    face!,
    round(
      both(
        [
          [400, 180],
          [290, 150],
          [180, 200],
          [150, 340],
          [200, 470],
          [300, 520],
          [400, 524],
        ],
        400,
      ),
      6,
    ),
  ],
  [
    "#1c1a1a",
    [
      ...stroke(
        [
          [196, 236],
          [270, 196],
          [356, 236],
        ],
        (t) => 46 * Math.sin(Math.PI * Math.min(1, t + 0.15)) + 6,
      ),
      ...stroke(
        [
          [444, 236],
          [530, 196],
          [604, 236],
        ],
        (t) => 46 * Math.sin(Math.PI * Math.min(1, 1.15 - t)) + 6,
      ),
      ...stroke(
        [
          [330, 440],
          [400, 420],
          [470, 440],
        ],
        14,
      ),
      ...stroke(
        [
          [216, 430],
          [250, 480],
          [320, 492],
        ],
        12,
      ),
      ...stroke(
        [
          [584, 430],
          [550, 480],
          [480, 492],
        ],
        12,
      ),
      ...oval(400, 392, 14, 9),
    ],
  ],
  ["#ffffff", [...oval(284, 326, 62), ...oval(516, 326, 62)]],
  ["#1c1a1a", [...oval(292, 330, 27), ...oval(516, 326, 62), ...hole(oval(516, 326, 54))]],
  [
    gold!,
    [
      ...stroke(
        [
          [150, 640],
          [210, 590],
          [270, 650],
          [200, 700],
          [160, 660],
        ],
        15,
      ),
      ...stroke(
        [
          [650, 640],
          [590, 590],
          [530, 650],
          [600, 700],
          [640, 660],
        ],
        15,
      ),
      ...[640, 720, 800].flatMap((y, i) =>
        stroke(
          [
            [350 - i * 8, y],
            [400, y + 18],
            [450 + i * 8, y],
          ],
          16,
        ),
      ),
    ],
  ],
];
// a silk purse tied with cord, 800 by 1100
export const luckyPouch = (
  [silk, trim, cord]: string[] = ["#e4376b", "#ffc93c", "#2a63c4"],
): Paint => [
  [
    cord!,
    [
      ...stroke(
        bow([360, 250], [170, 60], -0.3).map((b) => b.p),
        16,
      ),
      ...stroke(
        bow([440, 250], [630, 60], 0.3).map((b) => b.p),
        16,
      ),
      ...[170, 630].flatMap((x) => [
        ...oval(x, 60, 30),
        ...times(4, (i) => rod([x - 15 + i * 10, 80], [x - 24 + i * 16, 210], 8)).flat(),
      ]),
      ...times(5, (i) => rod([360 + i * 20, 960], [340 + i * 30, 1090], 10)).flat(),
    ],
  ],
  [
    silk!,
    [
      ...round(
        both(
          [
            [400, 300],
            [270, 300],
            [90, 500],
            [60, 740],
            [170, 920],
            [400, 960],
          ],
          400,
        ),
        6,
      ),
      ...round(
        both(
          [
            [400, 300],
            [320, 300],
            [210, 180],
            [260, 170],
            [330, 196],
            [400, 180],
          ],
          400,
        ),
        7,
      ),
    ],
  ],
  [
    trim!,
    [
      ...soft(300, 268, 200, 50, 20),
      ...bloom(400, 640, 170, 8, 0.2),
      ...stroke(
        [
          [150, 850],
          [400, 916],
          [650, 850],
        ],
        12,
      ),
    ],
  ],
  ["#ffffff", bloom(400, 640, 122, 8, 0.2)],
  [silk!, wheel(8, leaf(74, 40, 0.8), { x: 400, y: 640, r: 22 })],
  [trim!, oval(400, 640, 22)],
];
// a carp streamer swimming on the wind, 1400 by 460
export const koi = ([a, b, c]: string[] = ["#2a63c4", "#ffffff", "#ffc93c"]): Paint => [
  [
    a!,
    round(
      [
        [30, 120],
        [300, 60],
        [760, 90],
        [1080, 150],
        [1370, 30],
        [1290, 230],
        [1370, 430],
        [1080, 310],
        [760, 380],
        [300, 400],
        [30, 340],
      ],
      6,
    ),
  ],
  [
    b!,
    [
      ...times(4, (i) =>
        times(3 - (i % 2), (j) => [
          ...oval(480 + i * 130, 150 + (i % 2) * 42 + j * 84, 66, 42),
          ...hole(oval(470 + i * 130, 150 + (i % 2) * 42 + j * 84, 52, 32)),
        ]).flat(),
      ).flat(),
      ...round(
        [
          [30, 120],
          [110, 106],
          [120, 230],
          [110, 354],
          [30, 340],
        ],
        6,
      ),
      ...oval(270, 190, 62),
    ],
  ],
  [
    c!,
    [
      ...oval(70, 230, 26, 92),
      ...round(
        [
          [420, 380],
          [560, 380],
          [520, 450],
          [410, 450],
        ],
        5,
      ),
    ],
  ],
  ["#1c1a1a", oval(276, 190, 32)],
];
