import { beads, leaf, wheel } from "@arture/assets/festive";
import {
  box,
  dice,
  hole,
  type Ink,
  oval,
  type Pt,
  poly,
  put,
  round,
  spin,
  stroke,
  times,
} from "@arture/assets/pen";
import { card } from "../festive/card";

const RICE = "#fbf1e0";

// a figure of two triangles, as painted on mud walls: arms and legs in any pose, feet at 0,0
function figure(
  [la, ra]: [Pt, Pt],
  [ll, rl]: [Pt, Pt] = [
    [-16, 0],
    [18, 0],
  ],
  bun = true,
): Ink {
  const limb = (...p: Pt[]) => stroke(p, 5);
  return [
    ...poly([-22, -104], [22, -104], [0, -70]),
    ...poly([-18, -36], [0, -72], [18, -36]),
    ...oval(0, -124, 11),
    ...(bun ? oval(11, -133, 6) : []),
    ...limb([0, -112], [0, -102]),
    ...limb([-20, -102], [(-20 + la[0]) / 2 - 4, (-102 + la[1]) / 2 + 8], la),
    ...limb([20, -102], [(20 + ra[0]) / 2 + 4, (-102 + ra[1]) / 2 + 8], ra),
    ...limb([-9, -38], [(-9 + ll[0]) / 2 - 5, -20], ll),
    ...limb([9, -38], [(9 + rl[0]) / 2 + 5, -20], rl),
  ];
}
const DANCE = (i: number) =>
  figure(
    [
      [-46, -78],
      [46, -78],
    ],
    i % 2
      ? [
          [-24, 0],
          [10, -4],
        ]
      : [
          [-8, -4],
          [26, 0],
        ],
    i % 3 !== 0,
  );

const hut = (w: number): Ink => [
  ...poly([-w * 0.62, 0], [0, -w * 0.62], [w * 0.62, 0]),
  ...times(9, (i) =>
    stroke(
      [
        [-w * 0.5 + i * w * 0.125, 8],
        [-w * 0.5 + i * w * 0.125, w * 0.5],
      ],
      4,
    ),
  ).flat(),
  ...box(-w * 0.52, w * 0.5, w * 1.04, 6),
];
const tree = (tall: number, seed: number): Ink => {
  const r = dice(seed);
  return [
    ...stroke(
      [
        [0, 0],
        [4, -tall * 0.5],
        [0, -tall],
      ],
      (t) => 11 - 8 * t,
    ),
    ...times(15, (i) => {
      const y = -tall * (0.3 + i * 0.047);
      const s = i % 2 ? 1 : -1;
      const len = (1.25 - i * 0.05) * tall * 0.34;
      return [
        ...stroke(
          [
            [0, y],
            [s * len * 0.6, y - len * 0.3],
            [s * len, y - len * 0.52],
          ],
          4,
        ),
        ...times(7, (j) => {
          const t = 0.35 + j * 0.1;
          return put(leaf(20, 9), {
            x: s * len * t,
            y: y - len * 0.5 * t,
            turn: s * (j % 2 ? 10 : 100) + r.from(-8, 8),
          });
        }).flat(),
      ];
    }).flat(),
  ];
};
const lamp = (): Ink => [
  ...round(
    [
      [-26, -16],
      [0, -10],
      [26, -16],
      [16, 4],
      [-16, 4],
    ],
    8,
  ),
  ...put(leaf(30, 15), { y: -18 }),
];

// white rice paste on a red mud wall: a village dancing round its lamps
export function warli() {
  const c = card(1080, 1350, "#8a341d");
  c.surface("paper", 0.9);
  const saw = (y: number, flip: 1 | -1) =>
    times(27, (i) => poly([i * 40, y], [i * 40 + 20, y + 22 * flip], [i * 40 + 40, y])).flat();
  c.draw(
    "Top border",
    [
      ...box(0, 34, 1080, 5),
      ...saw(44, 1),
      ...box(0, 78, 1080, 5),
      ...times(54, (i) => oval(10 + i * 20, 94, 4)).flat(),
    ],
    RICE,
  );
  c.draw(
    "Foot border",
    [
      ...box(0, 1310, 1080, 5),
      ...saw(1304, -1),
      ...box(0, 1266, 1080, 5),
      ...times(54, (i) => oval(10 + i * 20, 1254, 4)).flat(),
    ],
    RICE,
  );
  c.draw(
    "Outer dancers",
    times(26, (i) => put(DANCE(i), { ...turned(i * (360 / 26), 322), size: 1 })).flat(),
    RICE,
  );
  c.draw(
    "Inner dancers",
    times(14, (i) => put(DANCE(i + 1), { ...turned(i * (360 / 14) + 9, 152), size: 0.86 })).flat(),
    RICE,
  );
  c.draw(
    "Lamps in the middle",
    [
      ...wheel(8, lamp(), { x: 540, y: 640, r: 84 }),
      ...oval(540, 640, 34),
      ...hole(oval(540, 640, 24)),
      ...beads(18, 138, 4, { x: 540, y: 640 }),
    ],
    "#ffc75a",
  );
  c.draw(
    "Village",
    [
      ...put(hut(130), { x: 120, y: 1120 }),
      ...put(hut(90), { x: 246, y: 1140 }),
      ...put(tree(210, 3), { x: 960, y: 1190 }),
      ...put(tree(190, 8), { x: 60, y: 300 }),
      ...put(tree(190, 9), { x: 1016, y: 300 }),
    ],
    RICE,
  );
  c.write("Title", "शुभ दीपावली", "Kalam", 98, [580, 1204, 560], RICE);
  return c.ops;
}
const turned = (deg: number, r: number) => {
  const [x, y] = spin(deg - 90, r, 540, 640);
  return { x, y, turn: deg };
};

// one bird in the line style of Mithila: every gap is filled, every edge has its line
const SWAN: Pt[] = [
  [-150, 20],
  [-60, -52],
  [40, -40],
  [92, -120],
  [70, -214],
  [96, -268],
  [150, -262],
  [160, -230],
  [128, -222],
  [150, -120],
  [132, 20],
  [60, 96],
  [-60, 100],
];
function swan(c: ReturnType<typeof card>, x: number, flip: boolean) {
  const at = { x, y: 866, size: 1.12, ...(flip && { flip, turn: 180 }) };
  const line = { stroke: { color: "#1c1a1a", width: 6 } };
  const tail = (len: number, w: number): Ink =>
    times(7, (i) => put(leaf(len - i * 5, w, 0.4), { x: -128, y: 18, turn: -112 + i * 17 })).flat();
  const bands = times(6, (row) => {
    const y = -26 + row * 20;
    const half = [66, 92, 98, 92, 78, 52][row]!;
    const mid = [-6, -8, -6, -2, 0, 0][row]!;
    return times(Math.round(half / 10), (i) => {
      const at: Pt = [mid - half + 12 + i * 20, y];
      return [...oval(...at, 9), ...hole(oval(...at, 6)), ...oval(...at, 2.6)];
    }).flat();
  }).flat();
  const neck = times(8, (i) => {
    const left = [101, 97, 91, 87, 85, 85, 88, 92][i]!;
    const y = -92 - i * 18;
    return stroke(
      [
        [left + 7, y],
        [left + 42 - Math.max(0, i - 4) * 2, y - 5],
      ],
      4,
    );
  }).flat();
  c.group("Swan", () => {
    c.draw("Tail", put(tail(104, 26), at), "#d62a2a", line);
    c.draw("Tail hearts", put(tail(72, 12), at), "#ffd23e");
    c.draw("Beak", put(poly([150, -262], [212, -236], [156, -224]), at), "#f08a1c", line);
    c.draw("Body", put(round(SWAN), at), "#fff8e6", line);
    c.draw("Scales", put(bands, at), "#1b7f4b");
    c.draw("Neck bands", put(neck, at), "#d62a2a");
    c.draw(
      "Eye",
      put([...oval(122, -246, 11), ...hole(oval(122, -246, 7)), ...oval(122, -246, 3.6)], at),
      "#1c1a1a",
    );
  });
}

// two swans, a lotus pond and a border, packed as tightly as a Mithila wall
export function mithila() {
  const c = card(1080, 1350, "#fbeecb");
  c.surface("paper", 0.6);
  const edge = (x: number, y: number, turn: number, n: number, gap: number): Ink =>
    put(
      times(n, (i) => [
        ...put(leaf(44, 24), { x: i * gap, y: 0, turn: 32 }),
        ...put(leaf(44, 24), { x: i * gap, y: 0, turn: 148 }),
      ]).flat(),
      { x, y, turn },
    );
  c.draw("Border", [...box(24, 24, 1032, 1302), ...hole(box(96, 96, 888, 1158))], "#c42121");
  c.draw(
    "Leaves of the border",
    [
      ...edge(48, 60, 0, 28, 36),
      ...edge(48, 1290, 0, 28, 36),
      ...edge(60, 110, 90, 32, 36),
      ...edge(1020, 110, 90, 32, 36),
    ],
    "#ffd23e",
  );
  for (const [m, width] of [
    [27, 6],
    [93, 6],
    [106, 4],
  ] as const)
    c.draw("Line of the border", `M${m} ${m}H${1080 - m}V${1350 - m}H${m}Z`, null, {
      stroke: { color: "#1c1a1a", width },
    });
  c.draw(
    "Pond",
    times(6, (i) =>
      times(13, (j) =>
        stroke(
          times(
            7,
            (k): Pt => [122 + j * 64 + k * 10.6 + (i % 2) * 20, 1090 + i * 24 + Math.sin(k) * 7],
          ).filter(([x]) => x < 960),
          3,
        ),
      ).flat(),
    ).flat(),
    "#2166a8",
  );
  const bloom = (x: number, y: number, s: number, fill: string) =>
    c.art(
      "Lotus",
      [
        ["#1c1a1a", times(9, (i) => put(leaf(118, 44, 0.6), { turn: -84 + i * 21 })).flat()],
        [fill, times(9, (i) => put(leaf(110, 36, 0.6), { turn: -84 + i * 21 })).flat()],
        ["#fff8e6", times(9, (i) => put(leaf(74, 14, 0.6), { turn: -84 + i * 21 })).flat()],
        ["#1c1a1a", times(7, (i) => put(leaf(60, 3, 0.6), { turn: -63 + i * 21 })).flat()],
      ],
      { x, y, size: s },
    );
  bloom(540, 1040, 1.9, "#e23b78");
  bloom(220, 1120, 1, "#f08a1c");
  bloom(860, 1120, 1, "#f08a1c");
  swan(c, 318, false);
  swan(c, 762, true);
  c.draw(
    "Flower wheel",
    [...wheel(16, leaf(70, 26), { x: 540, y: 500, r: 34 }), ...oval(540, 500, 24)],
    "#d62a2a",
  );
  c.draw(
    "Flower eyes",
    [...wheel(16, leaf(40, 9), { x: 540, y: 500, r: 46 }), ...oval(540, 500, 12)],
    "#ffd23e",
  );
  const r = dice(11);
  c.draw(
    "Seeds in every gap",
    times(260, () => {
      const [x, y] = [r.from(130, 950), r.from(440, 1060)];
      const near = [
        [330, 860, 200],
        [430, 660, 80],
        [750, 860, 200],
        [650, 660, 80],
        [540, 500, 110],
        [540, 950, 220],
      ].some(([a, b, d]) => Math.hypot(x - a!, y - b!) < d!);
      return near ? [] : put(leaf(18, 8), { x, y, turn: r.from(0, 360) });
    }).flat(),
    "#1b7f4b",
  );
  c.write("Title", "वसंत पंचमी", "Yatra One", 158, [540, 282, 840], "#c42121");
  c.write("Wish", "की हार्दिक शुभकामनाएँ", "Yatra One", 62, [540, 372, 800], "#1c1a1a");
  return c.ops;
}

// kites in three inks, a little out of line, the way a cheap press prints them
export function riso() {
  const c = card(1080, 1350, "#f4efe2");
  const inks = ["#ff4f5e", "#ffc71f", "#1f6fd0"] as const;
  const shape: Pt[] = [
    [0, -250],
    [200, 0],
    [0, 210],
    [-200, 0],
  ];
  const at: [x: number, y: number, size: number, turn: number, ink: 0 | 1 | 2][] = [
    [300, 380, 1.5, -18, 0],
    [690, 520, 1.65, 14, 1],
    [420, 720, 1.15, -10, 2],
    [910, 880, 0.62, 24, 0],
    [120, 830, 0.5, 20, 1],
  ];
  for (const [x, y, size, turn, ink] of at)
    c.draw(
      "Kite",
      put([...poly(...shape), ...poly([0, 210], [60, 290], [-60, 290])], { x, y, size, turn }),
      inks[ink],
      { blend: "multiply" },
    );
  for (const [x, y, size, turn, ink] of at)
    c.draw(
      "Sticks",
      put(
        [
          ...stroke(
            [
              [0, -250],
              [0, 210],
            ],
            7,
          ),
          ...stroke(
            times(13, (i): Pt => [-200 + i * 33.3, -46 * Math.sin((i / 12) * Math.PI)]),
            7,
          ),
        ],
        { x: x + 9, y: y + 7, size, turn },
      ),
      inks[((ink + 2) % 3) as 0],
      { blend: "multiply" },
    );
  c.write("Title", "Uttarayan", "Archivo Black", 176, [48, 1140, 1010], "#1f6fd0", {
    align: "left",
    spacing: -7,
    blend: "multiply",
  });
  c.write("Gujarati", "લપેટ!", "Baloo Bhai 2", 150, [1030, 190, 520], "#ff4f5e", {
    align: "right",
    blend: "multiply",
  });
  c.write(
    "Note",
    "Terrace open from 7 AM. Bring your own manja,\nwe have the chikki.",
    "Space Grotesk",
    34,
    [54, 1214, 900],
    "#1f6fd0",
    { align: "left", lineHeight: 1.35, weight: 700 },
  );
  c.surface("grain", 0.75, "soft-light");
  return c.ops;
}
