import {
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

// a painted sugar skull, 900 by 1000
export const sugarSkull = (
  [bone, a, b, c]: string[] = ["#fffaf0", "#e4376b", "#ffb52e", "#1f8a8a"],
): Paint => [
  [
    bone!,
    [
      ...hole(
        round(
          both(
            [
              [450, 30],
              [220, 60],
              [70, 230],
              [60, 450],
              [150, 620],
              [230, 660],
              [240, 760],
              [450, 780],
            ],
            450,
          ),
          6,
        ),
      ),
      ...soft(250, 640, 400, 300, 70),
    ],
  ],
  [
    a!,
    [
      [280, 440],
      [620, 440],
    ].flatMap(([x, y]) => bloom(x!, y!, 138, 9, 0.16)),
  ],
  [
    "#241436",
    [
      ...oval(280, 440, 88),
      ...oval(620, 440, 88),
      ...round(
        both(
          [
            [450, 560],
            [424, 580],
            [392, 640],
            [416, 660],
            [450, 634],
          ],
          450,
        ),
        7,
      ),
      ...box(290, 790, 320, 9),
      ...times(7, (i) => box(312 + i * 46, 744, 8, 96)).flat(),
    ],
  ],
  [
    b!,
    [
      ...wheel(8, leaf(92, 50, 0.7), { x: 450, y: 210, r: 30 }),
      ...oval(280, 440, 30),
      ...oval(620, 440, 30),
      ...[
        [150, 600],
        [750, 600],
      ].flatMap(([x, y]) => bloom(x!, y!, 46, 7, 0.24)),
      ...oval(450, 890, 15),
    ],
  ],
  [
    c!,
    [
      ...oval(450, 210, 26),
      ...[
        [250, 190, -34],
        [650, 190, 34],
        [330, 120, -16],
        [570, 120, 16],
      ].flatMap(([x, y, turn]) => put(leaf(76, 40, 0.8), { x: x!, y: y! + 30, turn: turn! })),
      ...[
        [150, 600],
        [750, 600],
      ].flatMap(([x, y]) => oval(x!, y!, 17)),
      ...[
        [388, 894],
        [512, 894],
      ].flatMap(([x, y]) => oval(x!, y!, 11)),
    ],
  ],
  [
    a!,
    [
      ...wheel(8, oval(0, 0, 10), { x: 450, y: 210, r: 140, from: 22 }),
      ...stroke(
        [
          [330, 330],
          [360, 300],
          [400, 320],
        ],
        9,
      ),
      ...stroke(
        [
          [570, 330],
          [540, 300],
          [500, 320],
        ],
        9,
      ),
    ],
  ],
];
// cut paper flags on a line, 1600 by 420
export const cutPaper = (
  c: string[] = ["#e4376b", "#ffb52e", "#1f8a8a", "#7b4fc4", "#f0641e"],
): Paint => [
  ["#5a4636", box(0, 22, 1600, 7)],
  ...c.map((fill, k): [string, Ink] => {
    const x = 26 + k * 316;
    return [
      fill,
      [
        ...poly(
          [x, 26],
          [x + 284, 26],
          [x + 284, 330],
          ...times(7, (i): Pt => [x + 284 - (i + 0.5) * 40.6, i % 2 ? 330 : 384]),
          [x, 330],
        ),
        ...hole([
          ...wheel(8, leaf(64, 32, 0.7), { x: x + 142, y: 176, r: 18 }),
          ...wheel(16, oval(0, 0, 7), { x: x + 142, y: 176, r: 104 }),
          ...[
            [30, 60],
            [254, 60],
            [30, 292],
            [254, 292],
          ].flatMap(([dx, dy]) =>
            put(poly([0, -20], [14, 0], [0, 20], [-14, 0]), { x: x + dx!, y: dy! }),
          ),
        ]),
      ],
    ];
  }),
];
// a cactus in flower, 700 by 1100
export const cactus = (
  [green, dark, flower]: string[] = ["#3f9a58", "#2b7342", "#e4376b"],
): Paint => [
  [
    green!,
    [
      ...rod([350, 200], [350, 1040], 210, true),
      ...stroke(
        [
          [350, 700],
          [180, 690],
          [110, 620],
          [104, 430],
        ],
        118,
      ),
      ...oval(104, 430, 59),
      ...stroke(
        [
          [350, 820],
          [520, 810],
          [590, 740],
          [596, 560],
        ],
        110,
      ),
      ...oval(596, 560, 55),
    ],
  ],
  [
    dark!,
    [
      ...[290, 350, 410].flatMap((x) => rod([x, 190], [x, 1060], 9, true)),
      ...rod([104, 440], [110, 610], 8, true),
      ...rod([596, 570], [590, 730], 8, true),
    ],
  ],
  [
    flower!,
    [
      [350, 92, 70],
      [104, 366, 50],
      [596, 500, 48],
    ].flatMap(([x, y, r]) => bloom(x!, y!, r!, 8, 0.24)),
  ],
  [
    "#ffc93c",
    [
      [350, 92, 24],
      [104, 366, 17],
      [596, 500, 16],
    ].flatMap(([x, y, r]) => oval(x!, y!, r!)),
  ],
];
// they run against the mask, so they are cut out of it
const eyes = [230, 670].flatMap((x) =>
  round(
    [
      [x, 690],
      [x + 90, 640],
      [x + 200, 690],
      [x + 110, 744],
    ],
    6,
  ),
);
// a feathered carnival mask, 1100 by 1000
export const carnivalMask = (
  [mask, trim, ...plume]: string[] = ["#6a2fb0", "#ffc93c", "#e4376b", "#18a0a8", "#ffb52e"],
): Paint => [
  ...plume.map((fill, k): [string, Ink] => [
    fill,
    times(5, (i) =>
      put(leaf(520 - Math.abs(i * 3 + k - 7) * 22, 92, 0.8), {
        x: 550 + (i * 3 + k - 7) * 30,
        y: 590,
        turn: (i * 3 + k - 7) * 9,
      }),
    ).flat(),
  ]),
  [
    trim!,
    [
      ...round(
        both(
          [
            [550, 590],
            [420, 540],
            [220, 520],
            [70, 600],
            [130, 780],
            [300, 870],
            [440, 830],
            [550, 730],
          ],
          550,
        ),
        6,
      ),
      ...eyes,
    ],
  ],
  [
    mask!,
    [
      ...round(
        both(
          [
            [550, 614],
            [420, 566],
            [230, 548],
            [108, 614],
            [156, 764],
            [306, 840],
            [430, 802],
            [550, 700],
          ],
          550,
        ),
        6,
      ),
      ...eyes,
    ],
  ],
  [
    trim!,
    [
      ...wheel(7, oval(0, 0, 11), { x: 550, y: 640, r: 92, from: -64, over: 128 }),
      ...put(poly([0, -44], [30, 0], [0, 44], [-30, 0]), { x: 550, y: 610 }),
      ...[
        [190, 650],
        [910, 650],
      ].flatMap(([x, y]) => bloom(x!, y!, 30, 6, 0.28)),
    ],
  ],
];
