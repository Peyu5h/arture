import {
  bow,
  box,
  hole,
  type Ink,
  oval,
  type Pt,
  poly,
  put,
  ring,
  round,
  soft,
  spin,
  stroke,
  times,
} from "./pen.ts";
import { leaf } from "./plants.ts";
import type { Art } from "./types.ts";

const band = (top: Pt[], thick: number): Ink => [
  {
    at: top[0]!,
    to: [
      ...top.slice(1).map((p, i) => bend(top, i, 0, p)),
      [
        [top.at(-1)![0], top.at(-1)![1]],
        [top.at(-1)![0], top.at(-1)![1] + thick],
        [top.at(-1)![0], top.at(-1)![1] + thick],
      ],
      ...top
        .slice(0, -1)
        .reverse()
        .map((p, i) => {
          const n = top.length - 2 - i;
          const [a, b] = bend(top, n, thick, p);
          return [b, a, [p[0], p[1] + thick]] as const;
        }),
      [[top[0]![0], top[0]![1] + thick], top[0]!, top[0]!],
    ],
  },
];
function bend(pts: Pt[], i: number, down: number, end: Pt) {
  const p = (n: number) => pts[Math.min(pts.length - 1, Math.max(0, n))]!;
  const [a, b, c, d] = [p(i - 1), p(i), p(i + 1), p(i + 2)];
  return [
    [b[0] + (c[0] - a[0]) / 6, b[1] + (c[1] - a[1]) / 6 + down],
    [c[0] - (d[0] - b[0]) / 6, c[1] - (d[1] - b[1]) / 6 + down],
    end,
  ] as const;
}
const line = (a: Pt, b: Pt, lift: number) => bow(a, b, lift, 8).map((l) => l.p);
const star = (x: number, y: number, r: number, n = 5, inner = 0.42): Ink =>
  poly(...times(n * 2, (i): Pt => spin((i * 180) / n - 90, i % 2 ? r * inner : r, x, y)));
const toothed = (x: number, y: number, r: number, n: number, depth: number): Ink =>
  star(x, y, r, n, 1 - depth);
// a ribbon in three pieces with light between the folds
const ribbon = (lift: number): Ink => {
  const y = 110 + lift * 260;
  const tail = (s: number): Ink => {
    const x = (v: number) => 800 + s * v;
    return s > 0
      ? poly(
          [x(520), y + 74],
          [x(780), y + 60],
          [x(700), y + 150],
          [x(780), y + 246],
          [x(520), y + 258],
        )
      : poly(
          [x(520), y + 258],
          [x(780), y + 246],
          [x(700), y + 150],
          [x(780), y + 60],
          [x(520), y + 74],
        );
  };
  return [
    ...band(line([204, y], [1396, y], lift), 190),
    ...tail(-1).flatMap((o) => put([o], { x: -14 })),
    ...tail(1).flatMap((o) => put([o], { x: 14 })),
  ];
};
const tails = (y: number): Ink => [
  ...poly([330, y], [470, y + 40], [420, 1180], [340, 1090], [235, 1130]),
  ...poly([670, y], [765, 1130], [660, 1090], [580, 1180], [530, y + 40]),
];
const cordon = (r: number, n: number, dot: number): Ink =>
  times(n, (i) => oval(...spin((i * 360) / n, r, 500, 500), dot)).flat();
const bulbs = (pts: Pt[]) => pts.flatMap(([x, y]) => hole(oval(x, y, 13)));
const along = (a: Pt, b: Pt, n: number) =>
  times(n, (i): Pt => [a[0] + ((b[0] - a[0]) * i) / (n - 1), a[1] + ((b[1] - a[1]) * i) / (n - 1)]);

const art = (name: string, tags: string, w: number, h: number, ink: Ink): Art => ({
  name,
  tags,
  use: "label behind words",
  w,
  h,
  ink,
});
export const LABELS: Art[] = [
  art("ribbon banner folded", "ribbon title sale award heading", 1600, 400, ribbon(0)),
  art("ribbon banner curved", "ribbon title vintage award heading", 1600, 460, ribbon(0.16)),
  art("ribbon flowing", "ribbon wave scroll title heading", 1600, 420, [
    ...band(
      [
        [60, 150],
        [330, 60],
        [620, 120],
        [900, 210],
        [1200, 170],
        [1540, 70],
      ],
      190,
    ),
  ]),
  art("corner sash", "ribbon diagonal new sale offer corner", 1000, 1000, [
    ...poly([420, 0], [780, 0], [1000, 220], [1000, 580]),
    ...hole(poly([452, 22], [466, 22], [978, 534], [978, 548])),
    ...hole(poly([742, 22], [756, 22], [978, 244], [978, 258])),
  ]),
  art("award seal with tails", "ribbon prize winner certificate quality rosette", 1000, 1200, [
    ...tails(760),
    ...toothed(500, 460, 440, 40, 0.09),
    ...hole(ring(500, 460, 348, 10)),
    ...hole(ring(500, 460, 322, 4)),
  ]),
  art("price burst", "sale offer discount price star sticker", 1000, 1000, [
    ...toothed(500, 500, 490, 28, 0.14),
    ...hole(ring(500, 500, 372, 8)),
  ]),
  art("comic burst", "bang wow sale explosion pop art", 1200, 900, [
    ...poly(
      ...times(28, (i): Pt => {
        const r = i % 2 ? 0.68 : [1, 0.86, 0.95, 0.82][(i / 2) % 4]!;
        const [x, y] = spin((i * 360) / 28 + 4, 1);
        return [600 + x * 590 * r, 450 + y * 440 * r];
      }),
    ),
  ]),
  art("vintage label", "plaque brand product whisky jam barber", 1400, 900, [
    ...plaque(0, 1400, 900),
    ...hole(plaque(34, 1400, 900)),
    ...plaque(44, 1400, 900),
  ]),
  art("round stamp badge", "logo seal vintage quality approved circle", 1000, 1000, [
    ...ring(500, 500, 490, 20),
    ...ring(500, 500, 456, 5),
    ...ring(500, 500, 300, 8),
    ...[star(0, 0, 34), star(0, 0, 34)].flatMap((s, i) => put(s, { x: 122 + i * 756, y: 500 })),
  ]),
  art("beaded badge", "logo label circle bakery jewellery", 1000, 1000, [
    ...cordon(478, 60, 15),
    ...oval(500, 500, 440),
    ...hole(ring(500, 500, 408, 6)),
  ]),
  art("crest shield", "school club team sport heraldic logo", 1000, 1200, [
    ...[0, 34, 58].flatMap((o, k): Ink => {
      const s = (i: number): Ink => [
        {
          at: [40 + i, 60 + i],
          to: [
            [
              [200, 90 + i],
              [360, 80 + i],
              [500, 20 + i * 1.1],
            ],
            [
              [640, 80 + i],
              [800, 90 + i],
              [960 - i, 60 + i],
            ],
            [
              [980 - i, 640],
              [860 - i * 0.7, 960 - i * 0.4],
              [500, 1180 - i * 1.2],
            ],
            [
              [140 + i * 0.7, 960 - i * 0.4],
              [20 + i, 640],
              [40 + i, 60 + i],
            ],
          ],
        },
      ];
      return k === 0 ? s(0) : k === 1 ? hole(s(o)) : s(o);
    }),
  ]),
  art("hang tag", "price label shop gift clothes string", 800, 1300, [
    ...poly([250, 190], [550, 190], [760, 400], [760, 1280], [40, 1280], [40, 400]),
    ...hole(oval(400, 330, 46)),
    ...stroke(
      [
        [384, 296],
        [318, 170],
        [350, 40],
        [460, 44],
        [470, 170],
        [416, 296],
      ],
      9,
    ),
  ]),
  art("hanging shop sign", "store cafe pub board open wood", 1300, 1000, [
    ...box(0, 40, 1300, 26),
    ...box(0, 0, 26, 420),
    ...stroke(
      [
        [26, 380],
        [150, 330],
        [240, 200],
        [250, 66],
      ],
      14,
    ),
    ...times(2, (i) => box(330 + i * 700, 66, 10, 190)).flat(),
    ...soft(200, 250, 970, 700, 60),
    ...hole(soft(228, 278, 914, 644, 44)),
    ...soft(240, 290, 890, 620, 38),
  ]),
  art("marquee arrow sign", "lights retro motel diner sale show bulbs", 1500, 1000, [
    ...poly([40, 280], [960, 280], [960, 60], [1470, 500], [960, 940], [960, 720], [40, 720]),
    ...bulbs([
      ...along([90, 328], [930, 328], 13),
      ...along([90, 672], [930, 672], 13),
      ...along([90, 397], [90, 603], 4),
      ...along([1006, 172], [1398, 500], 7),
      ...along([1006, 828], [1340, 548], 6),
    ]),
  ]),
  art("signpost", "direction wood arrow travel camping", 1000, 1300, [
    ...box(462, 0, 76, 1300),
    ...poly([90, 120], [800, 90], [960, 220], [800, 350], [90, 330]),
    ...poly([40, 520], [200, 400], [920, 420], [920, 650], [200, 640]),
  ]),
  art("peeling sticker", "round label new badge corner fold", 1000, 1000, [
    {
      at: [500, 10],
      to: [
        [
          [770, 10],
          [990, 230],
          [990, 500],
        ],
        [
          [990, 560],
          [980, 620],
          [960, 670],
        ],
        [
          [860, 640],
          [700, 740],
          [670, 960],
        ],
        [
          [616, 980],
          [560, 990],
          [500, 990],
        ],
        [
          [230, 990],
          [10, 770],
          [10, 500],
        ],
        [
          [10, 230],
          [230, 10],
          [500, 10],
        ],
      ],
    },
    ...poly([938, 702], [880, 800], [800, 880], [706, 938]).map((o) => ({
      ...o,
      to: [
        [
          [850, 690],
          [730, 780],
          [706, 938],
        ],
        [
          [810, 890],
          [890, 800],
          [938, 702],
        ],
      ] as typeof o.to,
    })),
  ]),
  art("laurel award badge", "winner prize best film festival selection", 1200, 900, [
    ...[-1, 1].flatMap((s) => {
      const at = bow([600 + s * 90, 860], [600 + s * 400, 60], s * -0.5, 40);
      return times(11, (i) => {
        const { p, turn } = at[Math.round(((i + 0.6) / 11.4) * 40)]!;
        return [-1, 1].flatMap((side) =>
          put(leaf(22), {
            x: p[0],
            y: p[1],
            turn: turn + side * 36,
            size: 1.12 - Math.abs(i - 5) * 0.055,
            flip: side > 0,
          }),
        );
      }).flat();
    }),
    ...star(600, 120, 54),
  ]),
];
function plaque(o: number, w: number, h: number): Ink {
  const [l, r, t, b] = [30 + o, w - 30 - o, 110 + o * 0.9, h - 110 - o * 0.9];
  const mid = w / 2;
  const nib = 92;
  return round(
    [
      [l + nib, t],
      [mid - 330, t],
      [mid - 170, t - 60],
      [mid, t - 84],
      [mid + 170, t - 60],
      [mid + 330, t],
      [r - nib, t],
      [r - 22, t + 30],
      [r, t + nib],
      [r - 26, h / 2],
      [r, b - nib],
      [r - 22, b - 30],
      [r - nib, b],
      [mid + 330, b],
      [mid + 170, b + 60],
      [mid, b + 84],
      [mid - 170, b + 60],
      [mid - 330, b],
      [l + nib, b],
      [l + 22, b - 30],
      [l, b - nib],
      [l + 26, h / 2],
      [l, t + nib],
      [l + 22, t + 30],
    ],
    6,
  );
}
