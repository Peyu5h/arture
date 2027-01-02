import {
  bow,
  box,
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
import { both, leaf, type Paint, rod } from "./leaf.ts";

// a carved pumpkin, 1000 by 900
export const pumpkin = (
  [skin, shade, glow, stem]: string[] = ["#f07a1c", "#cf5a0c", "#ffd84a", "#4f7a2a"],
): Paint => [
  [
    stem!,
    round(
      [
        [470, 200],
        [450, 110],
        [400, 40],
        [470, 20],
        [530, 100],
        [556, 200],
      ],
      5,
    ),
  ],
  [shade!, [...oval(190, 530, 170, 300), ...oval(810, 530, 170, 300)]],
  [skin!, [...oval(330, 530, 190, 330), ...oval(670, 530, 190, 330)]],
  [shade!, oval(500, 530, 196, 346)],
  [skin!, oval(500, 530, 170, 346)],
  [
    glow!,
    [
      ...poly([250, 480], [330, 360], [410, 480]),
      ...poly([590, 480], [670, 360], [750, 480]),
      ...poly([500, 500], [460, 570], [540, 570]),
      ...poly(
        [180, 620],
        [270, 650],
        [330, 620],
        [390, 660],
        [450, 640],
        [500, 670],
        [550, 640],
        [610, 660],
        [670, 620],
        [730, 650],
        [820, 620],
        [760, 740],
        [690, 720],
        [640, 790],
        [570, 750],
        [500, 800],
        [430, 750],
        [360, 790],
        [310, 720],
        [240, 740],
      ),
    ],
  ],
];

// a small ghost with its arms up, 800 by 1000
export const ghost = ([sheet, ink, cheek]: string[] = ["#ffffff", "#241436", "#ffb3c0"]): Paint => [
  [
    sheet!,
    round(
      [
        [400, 30],
        [230, 90],
        [150, 280],
        [140, 420],
        [40, 400],
        [20, 480],
        [140, 560],
        [120, 800],
        [90, 960],
        [200, 900],
        [290, 970],
        [400, 900],
        [510, 970],
        [600, 900],
        [710, 960],
        [680, 800],
        [660, 560],
        [780, 480],
        [760, 400],
        [660, 420],
        [650, 280],
        [570, 90],
      ],
      6,
    ),
  ],
  [ink!, [...oval(310, 320, 42, 58), ...oval(490, 320, 42, 58), ...oval(400, 440, 40, 52)]],
  [sheet!, [...oval(324, 300, 14, 18), ...oval(504, 300, 14, 18)]],
  [cheek!, [...oval(232, 400, 34, 22), ...oval(568, 400, 34, 22)]],
];

export const heart = (x: number, y: number, r: number, turn = 0): Ink =>
  put(
    round(
      [
        [0, -52],
        [-52, -96],
        [-108, -60],
        [-100, 6],
        [-52, 62],
        [0, 106],
        [52, 62],
        [100, 6],
        [108, -60],
        [52, -96],
      ],
      5.4,
    ),
    { x, y, size: r / 100, turn },
  );

// a clover with four leaves, 900 by 1000
export const clover = ([green, light]: string[] = ["#1f8a45", "#57b96b"]): Paint => [
  [
    green!,
    stroke(
      bow([450, 460], [560, 980], -0.16).map((b) => b.p),
      (t) => 20 + 16 * t,
    ),
  ],
  [green!, [...times(4, (i) => put(heart(0, -206, 188), { x: 450, y: 430, turn: i * 90 })).flat()]],
  [
    light!,
    times(4, (i) =>
      put(rod([0, -60], [0, -250], 9, true), { x: 450, y: 430, turn: i * 90 }),
    ).flat(),
  ],
];

// a painted egg, 700 by 900
export const egg = (
  [shell, a, b, c]: string[] = ["#8fd0e8", "#ffffff", "#ffc93c", "#f2719a"],
): Paint => {
  const wide = (y: number) =>
    320 * Math.sqrt(Math.max(0, 1 - ((y - 500) / (y < 500 ? 470 : 370)) ** 2));
  const band = (y: number, h: number) =>
    poly(
      [350 - wide(y), y],
      [350 + wide(y), y],
      [350 + wide(y + h), y + h],
      [350 - wide(y + h), y + h],
    );
  return [
    [
      shell!,
      round(
        times(28, (i): Pt => {
          const t = (i / 28) * 2 * Math.PI;
          const y = 500 - Math.cos(t) * (Math.cos(t) > 0 ? 470 : 370);
          return [350 + 320 * Math.sin(t), y];
        }),
        6,
      ),
    ],
    [a!, [...band(330, 26), ...band(620, 26)]],
    [c!, band(356, 264)],
    [b!, times(5, (i) => bloom(110 + i * 120, 488, 50, 7, 0.26)).flat()],
    [
      a!,
      [
        ...times(5, (i) => oval(110 + i * 120, 488, 17)).flat(),
        ...times(4, (i) => oval(200 + i * 100, 250, 15)).flat(),
        ...times(5, (i) => oval(150 + i * 100, 720, 15)).flat(),
      ],
    ],
  ];
};

// a rabbit looking out, 800 by 1000
export const rabbit = ([fur, inner, ink]: string[] = ["#fffaf2", "#f7b3c2", "#3a2a2a"]): Paint => [
  [
    fur!,
    [
      ...put(oval(0, -190, 82, 220), { x: 300, y: 420, turn: -8 }),
      ...put(oval(0, -190, 82, 220), { x: 500, y: 420, turn: 10 }),
      ...oval(400, 560, 260, 236),
      ...round(
        [
          [170, 1000],
          [200, 820],
          [300, 740],
          [500, 740],
          [600, 820],
          [630, 1000],
        ],
        6,
      ),
    ],
  ],
  [
    inner!,
    [
      ...put(oval(0, -180, 40, 164), { x: 300, y: 420, turn: -8 }),
      ...put(oval(0, -180, 40, 164), { x: 500, y: 420, turn: 10 }),
      ...oval(252, 636, 40, 26),
      ...oval(548, 636, 40, 26),
      ...round(
        [
          [372, 606],
          [428, 606],
          [400, 636],
        ],
        5,
      ),
    ],
  ],
  [
    ink!,
    [
      ...oval(310, 550, 21, 27),
      ...oval(490, 550, 21, 27),
      ...stroke(
        [
          [400, 636],
          [376, 668],
          [346, 664],
        ],
        8,
      ),
      ...stroke(
        [
          [400, 636],
          [424, 668],
          [454, 664],
        ],
        8,
      ),
    ],
  ],
];

// nine candles on one stand, 1100 by 900
export const menorah = (
  [metal, wax, flame]: string[] = ["#e0a33a", "#ffffff", "#ff9a3c"],
): Paint => {
  const at = times(9, (i) => 110 + i * 110);
  const arm = (k: number): Ink => {
    const r = k * 110;
    const pts = times(25, (i): Pt => {
      const a = (i / 24) * Math.PI;
      return [550 - r * Math.cos(a), 380 + r * 0.9 * Math.sin(a)];
    });
    return stroke(pts, 24);
  };
  return [
    [
      metal!,
      [
        ...[1, 2, 3, 4].flatMap(arm),
        ...box(536, 260, 28, 570),
        ...at.flatMap((x, i) => soft(x - 30, i === 4 ? 244 : 360, 60, 30, 10)),
        ...soft(390, 820, 320, 54, 20),
        ...oval(550, 800, 60, 34),
      ],
    ],
    [wax!, at.flatMap((x, i) => box(x - 14, i === 4 ? 104 : 220, 28, 142))],
    [flame!, at.flatMap((x, i) => put(leaf(84, 42, 0.7), { x, y: i === 4 ? 100 : 216 }))],
  ];
};

// an autumn leaf, 900 by 1000
export const mapleLeaf = ([fill, vein]: string[] = ["#d9481c", "#ffb25a"]): Paint => [
  [
    fill!,
    [
      ...poly(
        ...both(
          [
            [450, 20],
            [390, 190],
            [300, 140],
            [330, 330],
            [190, 230],
            [180, 300],
            [40, 290],
            [110, 440],
            [60, 480],
            [250, 640],
            [220, 720],
            [440, 690],
            [450, 760],
          ],
          450,
        ),
      ),
    ],
  ],
  [
    fill!,
    stroke(
      [
        [450, 680],
        [456, 820],
        [430, 980],
      ],
      (t) => 26 - 8 * t,
    ),
  ],
  [
    vein!,
    [
      ...rod([450, 110], [450, 720], 9),
      ...[
        [250, 310],
        [650, 310],
        [170, 460],
        [730, 460],
      ].flatMap(([x, y]) => rod([450, y! + 240], [x!, y!], 7)),
    ],
  ],
];

// a bow-tied present and a ring of roses for a card, both for any day
export const ribbonBow = ([a, b]: string[] = ["#d7261e", "#a51414"]): Paint => [
  [
    b!,
    [
      ...poly([440, 330], [300, 700], [390, 660], [430, 740], [500, 360]),
      ...poly([560, 330], [700, 700], [610, 660], [570, 740], [500, 360]),
    ],
  ],
  [
    a!,
    [
      ...round(
        [
          [500, 300],
          [380, 150],
          [200, 90],
          [90, 180],
          [90, 400],
          [210, 480],
          [390, 420],
        ],
        5,
      ),
      ...round(
        [
          [500, 300],
          [610, 420],
          [790, 480],
          [910, 400],
          [910, 180],
          [800, 90],
          [620, 150],
        ],
        5,
      ),
    ],
  ],
  [
    b!,
    [
      ...round(
        [
          [650, 220],
          [780, 190],
          [820, 300],
          [780, 400],
          [650, 380],
          [570, 310],
        ],
        6,
      ),
      ...round(
        [
          [430, 310],
          [350, 380],
          [220, 400],
          [180, 300],
          [220, 190],
          [350, 220],
        ],
        6,
      ),
    ],
  ],
  [a!, soft(430, 230, 140, 150, 40)],
];
