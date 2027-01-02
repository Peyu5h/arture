import { bow, box, type Ink, oval, poly, put, ring, round, soft, stroke, times } from "../pen.ts";
import { bloom } from "./flowers.ts";
import { leaf, type Paint, rod, wheel } from "./leaf.ts";

// a goldfish in a round bowl, 800 by 800
export const fishBowl = (
  [glass, water, fish]: string[] = ["#dff1f5", "#7fcbe0", "#f0641e"],
): Paint => [
  [glass!, [...oval(400, 440, 340), ...soft(210, 90, 380, 50, 20)]],
  [
    water!,
    round(
      [
        [78, 360],
        [240, 380],
        [400, 352],
        [560, 380],
        [722, 360],
        [734, 500],
        [640, 690],
        [400, 770],
        [160, 690],
        [66, 500],
      ],
      6,
    ),
  ],
  [
    fish!,
    [
      ...round(
        [
          [250, 540],
          [330, 460],
          [450, 450],
          [540, 520],
          [450, 600],
          [330, 610],
        ],
        5,
      ),
      ...put(leaf(170, 120, 0.9), { x: 510, y: 522, turn: 60 }),
      ...put(leaf(170, 120, 0.9), { x: 510, y: 526, turn: 122 }),
      ...put(leaf(90, 70, 0.9), { x: 390, y: 470, turn: 20 }),
    ],
  ],
  [
    "#ffffff",
    [
      ...oval(312, 520, 18),
      ...stroke(
        [
          [150, 330],
          [116, 430],
          [128, 540],
        ],
        (t) => 22 * Math.sin(Math.PI * Math.min(1, t + 0.12)) + 2,
      ),
    ],
  ],
  ["#22304a", oval(310, 522, 9)],
];
// hyacinths in a pot of green shoots, 700 by 1100
export const hyacinth = (
  [bell, light, pot]: string[] = ["#7b4fc4", "#b79be8", "#1f8a8a"],
): Paint => [
  [
    "#3f8f3a",
    [
      ...wheel(5, leaf(560, 76, 0.6), { x: 350, y: 900, r: 0, from: -40, over: 80 }),
      ...rod([350, 900], [350, 300], 30),
      ...rod([350, 900], [200, 420], 24),
      ...rod([350, 900], [500, 420], 24),
    ],
  ],
  [
    bell!,
    [
      [350, 120, 8],
      [196, 300, 6],
      [504, 300, 6],
    ].flatMap(([x, y, n]) =>
      times(n!, (i) =>
        [-1, 0, 1].flatMap((k) =>
          bloom(
            x! + k * 46 * Math.sin(((i + 1) / (n! + 1)) * Math.PI),
            y! + i * 48,
            38,
            5,
            0.34,
            i * 24 + k * 12,
          ),
        ),
      ).flat(),
    ),
  ],
  [
    light!,
    [
      [350, 120, 8],
      [196, 300, 6],
      [504, 300, 6],
    ].flatMap(([x, y, n]) =>
      times(n!, (i) =>
        [-1, 0, 1].flatMap((k) =>
          oval(x! + k * 46 * Math.sin(((i + 1) / (n! + 1)) * Math.PI), y! + i * 48, 10),
        ),
      ).flat(),
    ),
  ],
  [
    pot!,
    [...soft(150, 830, 400, 70, 14), ...poly([180, 900], [520, 900], [480, 1090], [220, 1090])],
  ],
  [
    "#ffc93c",
    times(7, (i) => poly([212 + i * 46, 930], [230 + i * 46, 986], [194 + i * 46, 986])).flat(),
  ],
];
// three tulips, 900 by 1100
export const tulips = (
  [petal, light, stem]: string[] = ["#d7261e", "#ff6f5e", "#2f7a3a"],
): Paint => {
  const one = (x: number, y: number, s: number, turn: number): [Ink, Ink] => [
    put(
      [
        ...round(
          [
            [0, 180],
            [-110, 100],
            [-130, -40],
            [-90, -150],
            [-40, -60],
            [0, -190],
            [40, -60],
            [90, -150],
            [130, -40],
            [110, 100],
          ],
          7,
        ),
      ],
      { x, y, size: s, turn },
    ),
    put(leaf(330, 120, 0.7), { x, y: y + 170 * s, size: s, turn }),
  ];
  const all = [one(450, 230, 1.1, 0), one(200, 420, 0.86, -14), one(700, 420, 0.86, 14)];
  return [
    [
      stem!,
      [
        ...rod([450, 420], [450, 1100], 20),
        ...stroke(
          bow([222, 560], [420, 1100], -0.12).map((b) => b.p),
          18,
        ),
        ...stroke(
          bow([678, 560], [480, 1100], 0.12).map((b) => b.p),
          18,
        ),
        ...put(leaf(420, 120, 0.5), { x: 440, y: 1090, turn: -32 }),
        ...put(leaf(420, 120, 0.5), { x: 460, y: 1090, turn: 32 }),
      ],
    ],
    [petal!, all.flatMap(([a]) => a)],
    [light!, all.flatMap(([, b]) => b)],
  ];
};
// a blue glass bead against envy, 800 by 1000
export const blueBead = (): Paint => [
  ["#8a93a8", [...box(395, 0, 10, 110), ...ring(400, 140, 42, 16)]],
  ["#1f4fbf", oval(400, 560, 380)],
  ["#ffffff", oval(400, 590, 246)],
  ["#5fc0ea", oval(400, 610, 168)],
  ["#0f172a", oval(400, 620, 84)],
  ["#ffffff", oval(366, 586, 20)],
];
