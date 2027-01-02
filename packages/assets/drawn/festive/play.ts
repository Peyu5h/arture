import {
  bow,
  box,
  dice,
  type Ink,
  oval,
  type Pt,
  poly,
  put,
  round,
  spin,
  stroke,
  times,
} from "../pen.ts";
import { bloom } from "./flowers.ts";
import { both, leaf, type Paint, rod, wheel } from "./leaf.ts";

// a paper kite, 800 by 1000. four patterns
export function kite(
  [a, b, c, d]: string[] = ["#e4344a", "#ffb627", "#fff3d6", "#14505c"],
  look: "sun" | "eye" | "cross" | "stripe" = "sun",
): Paint {
  const [top, right, foot, left]: Pt[] = [
    [400, 20],
    [740, 400],
    [400, 800],
    [60, 400],
  ];
  const mark: Record<typeof look, Paint> = {
    sun: [
      [b!, wheel(16, leaf(250, 70, 1), { x: 400, y: 400 })],
      [c!, oval(400, 400, 120)],
      [a!, oval(400, 400, 76)],
      [b!, oval(400, 400, 36)],
    ],
    eye: [
      [c!, [...oval(290, 360, 84), ...oval(510, 360, 84)]],
      [d!, [...oval(290, 360, 46), ...oval(510, 360, 46)]],
      [b!, poly([400, 440], [500, 560], [400, 680], [300, 560])],
    ],
    cross: [
      [b!, poly(top!, [400, 400], left!)],
      [d!, poly([400, 400], right!, foot!)],
      [c!, bloom(400, 400, 92, 8, 0.3)],
    ],
    stripe: [
      [b!, poly([230, 210], [315, 115], [655, 495], [570, 590])],
      [c!, poly([145, 305], [172, 275], [512, 655], [485, 685])],
      [d!, oval(400, 250, 60)],
    ],
  };
  return [
    [a!, poly(top!, right!, foot!, left!)],
    ...mark[look],
    [
      "#5b3a1e",
      [
        ...rod([400, 20], [400, 800], 7),
        ...stroke(
          bow([60, 400], [740, 400], 0.17).map((q) => q.p),
          7,
        ),
      ],
    ],
    [b!, poly([400, 770], [500, 940], [400, 900], [300, 940])],
    [d!, poly([400, 770], [440, 860], [400, 850], [360, 860])],
  ];
}
// the spool its thread is wound on, 900 by 420
export const spool = (c = "#e4344a"): Paint => [
  ["#b9782a", box(20, 190, 860, 40)],
  [
    c,
    round(
      [
        [220, 110],
        [450, 90],
        [680, 110],
        [700, 210],
        [680, 310],
        [450, 330],
        [220, 310],
        [200, 210],
      ],
      8,
    ),
  ],
  [
    "#ffffff66",
    times(9, (i) =>
      stroke(
        [
          [250 + i * 46, 100],
          [244 + i * 46, 210],
          [250 + i * 46, 320],
        ],
        6,
      ),
    ).flat(),
  ],
  ["#8a4f14", [...oval(200, 210, 44, 180), ...oval(700, 210, 44, 180)]],
  ["#e9b55c", [...oval(192, 210, 24, 150), ...oval(708, 210, 24, 150)]],
];

// wet colour thrown at a wall, about r wide round x, y
export function splash(x: number, y: number, r: number, seed: number): Ink {
  const d = dice(seed);
  const pool = times(26, (i) => spin((i * 360) / 26, r * d.from(0.56, 0.84), x, y));
  let turn = d.from(0, 90);
  const arms = times(9, () => {
    turn += d.from(18, 62);
    const long = r * d.from(0.95, 1.5);
    const fat = r * d.from(0.1, 0.24);
    const line = [
      spin(turn, r * 0.45, x, y),
      spin(turn + 2, long * 0.75, x, y),
      spin(turn, long, x, y),
    ];
    const far = [1.12, 1.24, 1.42].flatMap((k, i) => {
      const [px, py] = spin(turn + d.from(-3, 3), long * k, x, y);
      return oval(px, py, (fat * d.from(0.3, 0.5)) / (i + 1));
    });
    return [...stroke(line, (t) => fat * 2 * (1 - t) ** 1.5 + fat * 0.16), ...far];
  }).flat();
  return [
    ...round(pool, 6),
    ...arms,
    ...times(12, () => {
      const [px, py] = spin(d.from(0, 360), r * d.from(1, 1.7), x, y);
      return oval(px, py, r * d.from(0.01, 0.045));
    }).flat(),
  ];
}
// a bowl heaped with colour, 800 by 620
export const gulal = (c = "#ec1e79", metal = "#d9972c"): Paint => {
  const d = dice(c.length + c.charCodeAt(2));
  return [
    [
      c,
      [
        ...round(
          both(
            [
              [400, 40],
              [330, 80],
              [250, 170],
              [130, 270],
              [70, 350],
              [400, 390],
            ],
            400,
          ),
        ),
        ...times(40, () => oval(d.from(40, 760), d.from(60, 330), d.from(2, 9))).flat(),
      ],
    ],
    [
      "#ffffff55",
      stroke(
        [
          [300, 150],
          [220, 230],
          [170, 300],
        ],
        (t) => 26 * Math.sin(Math.PI * t) + 2,
      ),
    ],
    [
      metal,
      round(
        both(
          [
            [400, 330],
            [40, 330],
            [20, 350],
            [90, 480],
            [240, 590],
            [400, 600],
          ],
          400,
        ),
        7,
      ),
    ],
    ["#00000030", oval(400, 342, 372, 20)],
    [
      "#ffffff66",
      times(11, (i) =>
        put(leaf(54, 28, 0.7), { x: 150 + i * 50, y: 480 - (i - 5) ** 2 * 2 }),
      ).flat(),
    ],
  ];
};
// a brass water gun shooting colour, 1200 by 520
export const pichkari = (c = "#14a5dd"): Paint => [
  [
    c,
    [
      ...stroke(
        [
          [820, 260],
          [980, 200],
          [1180, 90],
        ],
        (t) => 14 + t * 46,
      ),
      ...splash(1090, 130, 60, 9),
    ],
  ],
  ["#d9972c", box(200, 200, 520, 120)],
  [
    "#8a4f14",
    [
      ...box(180, 180, 50, 160),
      ...box(690, 180, 50, 160),
      ...poly([740, 225], [820, 245], [820, 275], [740, 295]),
      ...box(40, 244, 150, 32),
      ...box(20, 200, 36, 120),
    ],
  ],
  [
    "#ffe08f",
    [
      ...box(230, 216, 460, 16),
      ...times(6, (i) => put(leaf(60, 36, 0.6), { x: 290 + i * 70, y: 296 })).flat(),
    ],
  ],
];
// a hand printed in colour, 700 by 900
export const handprint = (c = "#ec1e79"): Paint => [
  [
    c,
    [
      ...round([
        [176, 560],
        [190, 470],
        [330, 440],
        [480, 460],
        [520, 560],
        [490, 720],
        [400, 810],
        [280, 800],
        [196, 700],
      ]),
      ...rod([232, 380], [200, 200], 78, true),
      ...rod([330, 360], [326, 110], 80, true),
      ...rod([428, 375], [458, 160], 78, true),
      ...rod([516, 430], [578, 290], 66, true),
      ...rod([150, 640], [64, 520], 78, true),
    ],
  ],
];

// a drum on its side with sticks, 1200 by 760
export const dhol = (
  [wood, skin, trim, rope]: string[] = ["#a6232f", "#f8e9c8", "#ffb627", "#fff3d6"],
): Paint => [
  [
    wood!,
    round(
      [
        [210, 150],
        [420, 90],
        [600, 76],
        [780, 90],
        [990, 150],
        [1010, 380],
        [990, 610],
        [780, 670],
        [600, 684],
        [420, 670],
        [210, 610],
        [190, 380],
      ],
      7,
    ),
  ],
  [
    rope!,
    times(8, (i) => {
      const x = 230 + i * 96;
      const up: Pt = [x, 126 - Math.sin((i / 7) * Math.PI) * 42];
      const low: Pt = [x + 48, 636 + Math.sin(((i + 0.5) / 7) * Math.PI) * 34];
      const next: Pt = [x + 96, 126 - Math.sin((Math.min(7, i + 1) / 7) * Math.PI) * 42];
      return [...rod(up, low, 9), ...(i < 7 ? rod(low, next, 9) : [])];
    }).flat(),
  ],
  [trim!, [...oval(206, 380, 76, 268), ...oval(994, 380, 76, 268)]],
  [skin!, [...oval(196, 380, 56, 236), ...oval(1004, 380, 56, 236)]],
  ["#5b2310", [...oval(192, 380, 24, 104), ...oval(1008, 380, 24, 104)]],
  [trim!, box(480, 78, 240, 20)],
];
// two sticks for the garba, 900 square
export const dandiya = ([a, b]: string[] = ["#e4344a", "#ffb627"]): Paint =>
  [
    [45, a!, b!],
    [-45, b!, a!],
  ].flatMap(([turn, x, y]) => [
    [x as string, put(box(-24, -560, 48, 1120), { x: 450, y: 450, turn: turn as number })],
    [
      y as string,
      put(
        [
          ...times(8, (i) =>
            poly(
              [-24, -520 + i * 140],
              [24, -480 + i * 140],
              [24, -420 + i * 140],
              [-24, -460 + i * 140],
            ),
          ).flat(),
        ],
        { x: 450, y: 450, turn: turn as number },
      ),
    ],
    [
      "#fff3d6",
      put([...oval(0, -566, 34), ...oval(0, 566, 34)], { x: 450, y: 450, turn: turn as number }),
    ],
  ]) as Paint;
// wood burning in the yard, 1000 by 1000
export const bonfire = (): Paint => {
  const tongue = (x: number, h: number, w: number, lean = 0) =>
    put(
      round([
        [0, 0],
        [-w * 0.45, -h * 0.1],
        [-w * 0.5, -h * 0.35],
        [-w * 0.2, -h * 0.65],
        [0, -h],
        [w * 0.14, -h * 0.66],
        [w * 0.5, -h * 0.34],
        [w * 0.42, -h * 0.08],
      ]),
      { x, y: 800, turn: lean },
    );
  return [
    [
      "#ff9a2e>#e5381d",
      [
        ...tongue(500, 760, 420),
        ...tongue(310, 520, 260, -12),
        ...tongue(690, 540, 260, 12),
        ...tongue(190, 300, 160, -18),
        ...tongue(810, 320, 160, 18),
      ],
    ],
    [
      "#ffd75a>#ff9f1c",
      [...tongue(500, 540, 270), ...tongue(350, 330, 160, -8), ...tongue(650, 340, 160, 8)],
    ],
    ["#fffbe3>#ffe27a", tongue(500, 300, 140)],
    [
      "#7a4319",
      [
        [-13, 430],
        [11, 450],
        [0, 470],
      ].flatMap(([turn, w], i) =>
        put(box(-w!, -36, w! * 2, 72), { x: 500, y: 800 + i * 54, turn: turn! }),
      ),
    ],
    [
      "#d9a566",
      [
        [-13, 430],
        [11, 450],
        [0, 470],
      ].flatMap(([turn, w], i) =>
        put([...oval(-w!, 0, 20, 36), ...oval(w!, 0, 20, 36)], {
          x: 500,
          y: 800 + i * 54,
          turn: turn!,
        }),
      ),
    ],
  ];
};
