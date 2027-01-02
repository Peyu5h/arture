import {
  bow,
  box,
  hole,
  type Ink,
  oval,
  type Pt,
  put,
  round,
  soft,
  stroke,
  times,
} from "../pen.ts";
import { bloom } from "./flowers.ts";
import { leaf, type Paint, rod, wheel } from "./leaf.ts";

// a round paper lantern with a tassel, 700 by 1100
export const redLantern = (
  [silk, rib, gold]: string[] = ["#d7261e", "#a51414", "#f3b63a"],
): Paint => [
  [
    gold!,
    [
      ...box(346, 0, 8, 130),
      ...times(7, (i) => rod([322 + i * 9.3, 700], [306 + i * 14.6, 1080], 7)).flat(),
      ...oval(350, 690, 40, 34),
    ],
  ],
  [silk!, oval(350, 380, 320, 262)],
  [
    rib!,
    [0.25, 0.55, 0.82].flatMap((k) => [
      ...oval(350, 380, 320 * k, 262),
      ...hole(oval(350, 380, 320 * k - 9, 258)),
    ]),
  ],
  [gold!, [...soft(230, 104, 240, 44, 12), ...soft(230, 612, 240, 44, 12)]],
];

// a curling good luck cloud, 900 by 420
export function luckyCloud(c = "#f3b63a"): Paint {
  const curl = (x: number, y: number, r: number, flip = false): Ink => {
    const turns = times(40, (i): Pt => {
      const a = (i / 39) * Math.PI * 3.4;
      const k = r * (1 - i / 48);
      return [Math.cos(a) * k * (flip ? -1 : 1), Math.sin(a) * k];
    });
    return put(
      stroke(turns, (t) => 22 - 10 * t),
      { x, y },
    );
  };
  return [
    [
      c,
      [
        ...curl(290, 210, 130),
        ...curl(560, 170, 160, true),
        ...curl(740, 280, 90, true),
        ...stroke(
          [
            [30, 330],
            [200, 345],
            [420, 330],
            [660, 372],
            [880, 352],
          ],
          (t) => 22 * Math.sin(Math.PI * Math.min(1, t + 0.12)) + 2,
        ),
      ],
    ],
  ];
}

// plum blossom on a bare branch, 1200 by 900, growing from the lower left
export function blossoms(
  [bark, petal, heart, bud]: string[] = ["#5a2a1e", "#f28aa5", "#c8213f", "#ffd1dc"],
): Paint {
  const main = bow([-20, 860], [1120, 170], -0.16).map((b) => b.p);
  const twig = (at: number, to: Pt, bend: number) => bow(main[at]!, to, bend).map((b) => b.p);
  const twigs = [
    twig(7, [330, 250], 0.18),
    twig(12, [760, 690], 0.16),
    twig(16, [840, 90], 0.14),
    twig(19, [1160, 420], 0.2),
  ];
  const open: [Pt, number][] = [
    [[330, 250], 74],
    [twigs[0]![12]!, 50],
    [main[10]!, 64],
    [twigs[2]![13]!, 48],
    [[840, 90], 66],
    [[700, 640], 56],
    [[760, 700], 70],
    [main[20]!, 62],
    [[1160, 420], 68],
    [[1120, 170], 54],
    [main[3]!, 46],
  ];
  const flower = ([x, y]: Pt, r: number): Ink =>
    wheel(5, put(oval(0, -r * 0.52, r * 0.5, r * 0.54), {}), { x, y, r: 0 });
  return [
    [
      bark!,
      [...stroke(main, (t) => 46 - 34 * t), ...twigs.flatMap((t) => stroke(t, (k) => 20 - 14 * k))],
    ],
    [petal!, open.flatMap(([p, r]) => flower(p, r))],
    [
      bud!,
      open.flatMap(([[x, y], r]) =>
        wheel(5, leaf(r * 0.5, r * 0.3), { x, y, r: r * 0.16, from: 36 }),
      ),
    ],
    [
      heart!,
      [
        ...open.flatMap(([[x, y], r]) => [
          ...oval(x, y, r * 0.16),
          ...wheel(5, oval(0, 0, r * 0.06), { x, y, r: r * 0.42, from: 36 }),
        ]),
        ...[twigs[0]![18]!, twigs[3]![10]!, main[6]!, main[14]!, main[22]!].flatMap(([x, y]) =>
          oval(x, y, 17, 20),
        ),
      ],
    ],
  ];
}

// a goat looking over its shoulder, for its year. 1000 by 900
export const goat = ([coat, horn, mark]: string[] = ["#fff6e6", "#f3b63a", "#d7261e"]): Paint => [
  [
    coat!,
    [
      // body, legs, neck and head
      ...round(
        [
          [250, 430],
          [360, 380],
          [560, 400],
          [700, 380],
          [800, 430],
          [830, 540],
          [780, 640],
          [600, 670],
          [400, 668],
          [270, 620],
          [222, 520],
        ],
        5,
      ),
      ...[
        [300, 600, 300, 860],
        [392, 620, 404, 860],
        [640, 620, 628, 860],
        [744, 590, 756, 860],
      ].flatMap(([a, b, c, d]) => rod([a!, b!], [c!, d!], 52, true)),
      ...round(
        [
          [700, 470],
          [690, 330],
          [730, 230],
          [820, 210],
          [860, 300],
          [850, 470],
          [790, 560],
        ],
        5,
      ),
      ...round(
        [
          [720, 250],
          [770, 180],
          [850, 180],
          [920, 250],
          [950, 310],
          [920, 340],
          [850, 330],
          [770, 320],
        ],
        5,
      ),
      ...put(leaf(110, 52, 0.8), { x: 742, y: 226, turn: -74 }),
      ...put(leaf(110, 66, 0.9), { x: 240, y: 440, turn: -40 }),
      ...put(leaf(110, 48, 0.9), { x: 880, y: 330, turn: 176 }),
    ],
  ],
  [
    horn!,
    [
      ...stroke(
        bow([780, 196], [590, 130], -0.42).map((b) => b.p),
        (t) => 46 - 36 * t,
      ),
      ...stroke(
        bow([812, 186], [660, 60], -0.42).map((b) => b.p),
        (t) => 46 - 36 * t,
      ),
      ...[
        [300, 860],
        [404, 860],
        [628, 860],
        [756, 860],
      ].flatMap(([x, y]) => soft(x! - 28, y! - 18, 56, 34, 8)),
    ],
  ],
  [
    mark!,
    [
      ...oval(858, 250, 11, 13),
      ...bloom(500, 530, 84, 8, 0.24),
      ...bloom(350, 510, 44, 6, 0.24),
      ...bloom(654, 520, 44, 6, 0.24),
      ...soft(690, 440, 172, 34, 16),
      ...oval(778, 492, 24),
    ],
  ],
  [horn!, [...oval(500, 530, 28), ...oval(350, 510, 14), ...oval(654, 520, 14)]],
];

// a string of firecrackers, 420 by 1200
export const crackers = ([red, gold]: string[] = ["#d7261e", "#f3b63a"]): Paint => {
  const one = (x: number, y: number, turn: number): [Ink, Ink] => [
    put(soft(-34, 0, 68, 190, 14), { x, y, turn }),
    put([...soft(-36, 18, 72, 18, 4), ...soft(-36, 154, 72, 18, 4)], { x, y, turn }),
  ];
  const all = times(5, (i) => [one(200, 130 + i * 180, 34), one(220, 130 + i * 180, -34)]).flat();
  return [
    [
      gold!,
      [
        ...box(204, 0, 12, 1000),
        ...oval(210, 60, 44),
        ...times(5, (i) => rod([190 + i * 10, 1060], [170 + i * 20, 1190], 8)).flat(),
      ],
    ],
    [red!, all.flatMap(([a]) => a)],
    [gold!, all.flatMap(([, b]) => b)],
  ];
};

// a boat-shaped gold ingot, 800 by 440
export const ingot = (
  [gold, shade, light]: string[] = ["#f3b63a", "#c98512", "#ffe7a0"],
): Paint => [
  [
    gold!,
    round(
      [
        [20, 120],
        [140, 210],
        [400, 236],
        [660, 210],
        [780, 120],
        [720, 300],
        [580, 420],
        [220, 420],
        [80, 300],
      ],
      5,
    ),
  ],
  [
    shade!,
    round(
      [
        [60, 170],
        [200, 240],
        [400, 260],
        [600, 240],
        [740, 170],
        [620, 290],
        [400, 320],
        [180, 290],
      ],
      5,
    ),
  ],
  [light!, oval(400, 196, 190, 96)],
  [gold!, oval(400, 214, 170, 74)],
];

// a moon cake with a flower pressed in its top, 900 by 760
// a long boat with a dragon at its head, 1700 by 760
// sticky rice tied in a leaf, 700 by 640
