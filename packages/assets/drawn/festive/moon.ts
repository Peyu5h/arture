import {
  box,
  type Cubic,
  hole,
  type Ink,
  oval,
  type Pt,
  poly,
  put,
  round,
  stroke,
  times,
} from "../pen.ts";
import { both, leaf, type Paint, wheel } from "./leaf.ts";

// a thin moon, 800 square
export function crescent(x = 400, y = 400, r = 380, thick = 0.34): Ink {
  const tip = 0.72;
  const inner = r * (1 - thick);
  // the inner edge is a circle through both tips and the thickest point
  const cx = (r * r - inner * inner) / (2 * (inner + r * Math.cos(tip)));
  const near = Math.atan2(r * Math.sin(tip), r * Math.cos(tip) - cx);
  const arc = (c: number, size: number, from: number, to: number): Cubic[] => {
    const n = 6;
    const step = (to - from) / n;
    const k = (4 / 3) * Math.tan(step / 4) * size;
    const on = (a: number): Pt => [x + c + size * Math.cos(a), y - size * Math.sin(a)];
    return times(n, (i): Cubic => {
      const [a, b] = [from + i * step, from + (i + 1) * step];
      const [p, q] = [on(a), on(b)];
      return [
        [p[0] - k * Math.sin(a), p[1] - k * Math.cos(a)],
        [q[0] + k * Math.sin(b), q[1] + k * Math.cos(b)],
        q,
      ];
    });
  };
  const round = 2 * Math.PI;
  return [
    {
      at: [x + r * Math.cos(tip), y - r * Math.sin(tip)],
      to: [...arc(0, r, tip, round - tip), ...arc(cx, inner + cx, round - near, near)],
    },
  ];
}
export const star = (x: number, y: number, r: number, n = 5, deep = 0.42, turn = 0): Ink =>
  poly(
    ...times(n * 2, (i): Pt => {
      const a = ((turn - 90 + (i * 180) / n) * Math.PI) / 180;
      const k = i % 2 ? r * deep : r;
      return [x + k * Math.cos(a), y + k * Math.sin(a)];
    }),
  );
// a star of eight points made of two squares
export const khatim = (x: number, y: number, r: number): Ink =>
  [0, 45].flatMap((turn) =>
    put(poly([-r, -r], [r, -r], [r, r], [-r, r]), { x, y, turn, size: 0.72 }),
  );

// a metal lantern with coloured glass, 500 by 1200
export const fanous = (
  [metal, glass, glow]: string[] = ["#e0a33a", "#ffd98a", "#fff6d8"],
): Paint => {
  const mid = (half: Pt[], k = 7) => round(both(half, 250), k);
  return [
    [metal!, [...box(246, 0, 8, 190), ...oval(250, 200, 34), ...hole(oval(250, 200, 20))]],
    [
      metal!,
      mid([
        [250, 220],
        [236, 260],
        [200, 300],
        [130, 380],
        [96, 430],
        [250, 430],
      ]),
    ],
    [glass!, poly([120, 430], [380, 430], [430, 560], [380, 880], [120, 880], [70, 560])],
    [glow!, put(leaf(330, 130, 0.5, 0.4), { x: 250, y: 850 })],
    [
      metal!,
      [
        ...box(96, 420, 308, 26),
        ...box(104, 870, 292, 30),
        ...stroke(
          [
            [120, 430],
            [70, 560],
            [120, 880],
          ],
          14,
        ),
        ...stroke(
          [
            [380, 430],
            [430, 560],
            [380, 880],
          ],
          14,
        ),
        ...stroke(
          [
            [210, 440],
            [196, 560],
            [212, 880],
          ],
          10,
        ),
        ...stroke(
          [
            [290, 440],
            [304, 560],
            [288, 880],
          ],
          10,
        ),
        ...box(74, 552, 352, 14),
      ],
    ],
    [
      metal!,
      mid([
        [250, 896],
        [130, 896],
        [150, 960],
        [210, 1000],
        [230, 1050],
        [250, 1110],
      ]),
    ],
    [metal!, oval(250, 1120, 16)],
  ];
};
// domes and towers standing on a line, 1600 by 900
export const mosque = (c = "#0c3b3a", window = "#ffd98a"): Paint => {
  // turned to run the way the walls do, so the two join
  const dome = (x: number, y: number, r: number): Ink => [
    ...hole(
      round(
        both(
          [
            [x, y - r * 1.5],
            [x - r * 0.2, y - r * 1.28],
            [x - r * 0.72, y - r * 0.95],
            [x - r * 1.06, y - r * 0.45],
            [x - r * 0.9, y + r * 0.02],
            [x, y + r * 0.04],
          ],
          x,
        ),
        6.4,
      ),
    ),
    ...box(x - 3, y - r * 1.9, 6, r * 0.5),
    ...crescent(x, y - r * 2.02, r * 0.16, 0.4),
  ];
  const tower = (x: number, w: number, top: number): Ink => [
    ...box(x - w / 2, top, w, 900 - top),
    ...box(x - w * 0.8, top + 120, w * 1.6, 16),
    ...box(x - w * 0.8, top + 300, w * 1.6, 16),
    ...dome(x, top, w * 0.62),
  ];
  const arch = (x: number, y: number, w: number, h: number): Ink =>
    poly(
      [x - w / 2, y],
      [x - w / 2, y - h * 0.6],
      [x - w * 0.3, y - h * 0.84],
      [x, y - h],
      [x + w * 0.3, y - h * 0.84],
      [x + w / 2, y - h * 0.6],
      [x + w / 2, y],
    );
  return [
    [
      c,
      [
        ...box(300, 550, 1000, 350),
        ...box(590, 470, 420, 430),
        ...dome(800, 480, 200),
        ...dome(430, 560, 108),
        ...dome(1170, 560, 108),
        ...tower(200, 62, 250),
        ...tower(1400, 62, 250),
        ...tower(530, 40, 370),
        ...tower(1070, 40, 370),
        ...box(0, 820, 1600, 80),
      ],
    ],
    [
      window,
      [
        ...arch(800, 900, 170, 300),
        ...[400, 470, 1130, 1200].flatMap((x) => arch(x, 860, 48, 130)),
        ...[650, 950].flatMap((x) => arch(x, 860, 60, 190)),
      ],
    ],
  ];
};
// dates in a bowl, 900 by 560
export const dates = (): Paint => [
  [
    "#6b2e14",
    [
      [200, 200, -20],
      [330, 150, 15],
      [470, 140, -10],
      [610, 155, 20],
      [710, 210, -15],
      [270, 240, 30],
      [420, 220, -25],
      [560, 230, 12],
      [650, 250, -30],
    ].flatMap(([x, y, turn]) => put(oval(0, 0, 84, 46), { x: x!, y: y!, turn: turn! })),
  ],
  [
    "#b86a3a",
    [
      [200, 190, -20],
      [330, 140, 15],
      [470, 130, -10],
      [610, 145, 20],
      [420, 210, -25],
      [560, 220, 12],
    ].flatMap(([x, y, turn]) => put(oval(-16, -12, 34, 9), { x: x!, y: y!, turn: turn! })),
  ],
  [
    "#0f6f74",
    round(
      both(
        [
          [450, 260],
          [70, 260],
          [50, 280],
          [140, 430],
          [300, 520],
          [450, 530],
        ],
        450,
      ),
      7,
    ),
  ],
  [
    "#ffd98a",
    [
      ...times(9, (i) => khatim(130 + i * 80, 360 + (i % 2) * 0, 22)).flat(),
      ...box(70, 270, 760, 10),
    ],
  ],
];
// a many pointed star pattern to lay behind things, tiled over w by h
export const tiles = (w: number, h: number, s: number, c: string): Paint => [
  [
    c,
    times(Math.ceil(w / s) + 1, (i) =>
      times(Math.ceil(h / s) + 1, (j) => [
        ...khatim(i * s, j * s, s * 0.34),
        ...hole(khatim(i * s, j * s, s * 0.3)),
      ]).flat(),
    ).flat(),
  ],
];
export const rays = (n: number, r: number, x: number, y: number): Ink =>
  wheel(n, poly([0, 0], [-r * (Math.PI / n / 2), -r], [r * (Math.PI / n / 2), -r]), { x, y });
