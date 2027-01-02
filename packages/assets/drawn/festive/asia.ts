import { bow, box, hole, oval, poly, put, round, soft, stroke, times } from "../pen.ts";
import { bloom } from "./flowers.ts";
import { both, leaf, type Paint, rod, wheel } from "./leaf.ts";
import { star } from "./moon.ts";

// a star lantern on a stick, 900 by 1300
export const starLantern = (
  [red, gold, tail]: string[] = ["#d7261e", "#ffc93c", "#2f9e7a"],
): Paint => [
  ["#8a5a2b", rod([450, 420], [450, 1290], 16)],
  [gold!, [...oval(450, 420, 400), ...hole(oval(450, 420, 380))]],
  [red!, star(450, 420, 390, 5, 0.42)],
  [gold!, [...star(450, 420, 250, 5, 0.42), ...hole(star(450, 420, 210, 5, 0.42))]],
  [gold!, wheel(5, [...box(-3, -170, 6, 170)], { x: 450, y: 420, r: 190 })],
  [
    tail!,
    [60, 840].flatMap((x) =>
      times(5, (i) => rod([x - 20 + i * 10, 430], [x - 36 + i * 18, 640], 9)).flat(),
    ),
  ],
];

// a leaf hat seen from the side, 1000 by 460
export const leafHat = ([straw, line]: string[] = ["#f2dfae", "#c9a45a"]): Paint => [
  ["#b4862f", oval(500, 404, 470, 48)],
  [
    straw!,
    round(
      both(
        [
          [500, 20],
          [470, 40],
          [30, 400],
          [120, 420],
          [500, 432],
        ],
        500,
      ),
      9,
    ),
  ],
  [
    line!,
    [
      ...times(6, (i) => {
        const y = 110 + i * 56;
        const w = (y - 20) * 1.24;
        return stroke(
          [
            [500 - w, y + 4],
            [500, y + 26],
            [500 + w, y + 4],
          ],
          5,
        );
      }).flat(),
      ...[-0.6, -0.2, 0.2, 0.6].flatMap((k) =>
        stroke(
          [
            [500, 40],
            [500 + k * 400, 400],
          ],
          4,
        ),
      ),
    ],
  ],
];

// a square cake in leaves and string, 800 by 800
export const squareCake = (
  [green, dark, string]: string[] = ["#3f8f3a", "#2f7230", "#ffe9b5"],
): Paint => [
  [green!, soft(40, 40, 720, 720, 60)],
  [dark!, [...poly([60, 90], [400, 400], [60, 710]), ...poly([740, 90], [400, 400], [740, 710])]],
  [
    string!,
    [
      ...[0.32, 0.68].flatMap((k) => [
        ...box(40 + 720 * k - 8, 40, 16, 720),
        ...box(40, 40 + 720 * k - 8, 720, 16),
      ]),
      ...wheel(2, oval(0, -60, 30, 62), { x: 530, y: 270, r: 0, from: -35, over: 140 }),
      ...oval(530, 270, 26),
    ],
  ],
];

// a mountain of snow above its clouds, 1400 by 800
// little prayer flags on a line, 1600 by 420
// a brass plate with barley shoots, red tika and a lamp, 1100 by 640
// a dog with a garland and a tika, 900 by 1000
// a basket of flowers and candles to set on the water, 1000 by 760
export const krathong = (
  [petal, deep, flame]: string[] = ["#ff8fb0", "#3f8f3a", "#ffb52e"],
): Paint => [
  [
    deep!,
    [
      ...wheel(11, leaf(250, 110, 0.9), { x: 500, y: 560, r: 130, from: -82, over: 164 }),
      ...oval(500, 610, 360, 110),
    ],
  ],
  [petal!, [...wheel(13, leaf(210, 90, 0.8), { x: 500, y: 560, r: 60, from: -78, over: 156 })]],
  ["#ffd3df", wheel(9, leaf(160, 70, 0.8), { x: 500, y: 566, r: 30, from: -64, over: 128 })],
  ["#fff6e0", [...box(484, 180, 32, 330), ...box(404, 250, 20, 270), ...box(576, 250, 20, 270)]],
  [
    flame!,
    [
      [500, 176, 92],
      [414, 246, 62],
      [586, 246, 62],
    ].flatMap(([x, y, h]) => put(leaf(h!, h! * 0.5, 0.7), { x: x!, y: y! })),
  ],
  [
    deep!,
    round(
      [
        [150, 590],
        [500, 660],
        [850, 590],
        [760, 720],
        [500, 752],
        [240, 720],
      ],
      6,
    ),
  ],
  [
    "#ffc93c",
    times(8, (i) => bloom(220 + i * 80, 660 + Math.sin((i / 7) * Math.PI) * 34, 24, 8, 0.2)).flat(),
  ],
];

// an elephant blowing water, 1100 by 900
export const elephant = (
  [skin, shade, cloth, trim]: string[] = ["#7f95b2", "#63799a", "#d7265e", "#ffc93c"],
): Paint => [
  [shade!, [...rod([470, 560], [470, 850], 110, true), ...rod([790, 560], [790, 850], 110, true)]],
  [
    skin!,
    [
      ...round(
        [
          [360, 380],
          [460, 260],
          [660, 220],
          [860, 270],
          [960, 400],
          [960, 600],
          [880, 680],
          [600, 690],
          [420, 650],
          [350, 540],
        ],
        6,
      ),
      ...rod([560, 600], [560, 860], 120, true),
      ...rod([880, 580], [880, 860], 120, true),
      ...oval(330, 360, 190, 200),
      ...stroke(
        [
          [210, 400],
          [130, 480],
          [80, 420],
          [84, 300],
          [130, 220],
        ],
        (t) => 120 - 74 * t,
      ),
      ...stroke(
        bow([956, 380], [1040, 560], -0.2).map((b) => b.p),
        (t) => 20 - 8 * t,
      ),
    ],
  ],
  [
    shade!,
    round(
      [
        [400, 220],
        [500, 210],
        [560, 320],
        [530, 460],
        [440, 520],
        [390, 420],
        [372, 300],
      ],
      5,
    ),
  ],
  ["#22304a", oval(262, 330, 15, 18)],
  [
    "#fff6e0",
    stroke(
      bow([250, 470], [140, 560], -0.3).map((b) => b.p),
      (t) => 34 - 24 * t,
    ),
  ],
  [
    cloth!,
    round(
      [
        [560, 236],
        [700, 216],
        [840, 260],
        [850, 500],
        [700, 530],
        [566, 500],
      ],
      9,
    ),
  ],
  [
    trim!,
    [
      ...stroke(
        [
          [566, 500],
          [700, 530],
          [850, 500],
        ],
        18,
      ),
      ...times(7, (i) => oval(584 + i * 42, 532 + Math.sin((i / 6) * Math.PI) * 16, 11)).flat(),
      ...bloom(706, 370, 74, 10, 0.24),
      ...round(
        [
          [280, 180],
          [340, 160],
          [390, 200],
          [340, 240],
          [280, 236],
        ],
        5,
      ),
    ],
  ],
  [cloth!, oval(706, 370, 28)],
  [
    "#3fb4e8",
    [
      [130, 130, 24],
      [70, 90, 18],
      [190, 80, 20],
      [120, 40, 14],
      [40, 160, 13],
      [230, 140, 13],
    ].flatMap(([x, y, r]) => put(leaf(r! * 2.6, r! * 1.7, 0.8), { x: x!, y: y! + r! })),
  ],
];
