import {
  bow,
  box,
  dice,
  hole,
  type Ink,
  oval,
  type Pt,
  poly,
  put,
  ring,
  round,
  spin,
  stroke,
  times,
} from "./pen.ts";
import { branch, coin, cutLeaf, daisy, printed } from "./plants.ts";
import type { Art } from "./types.ts";

const rim = (x: number, y: number, w: number, h: number, t: number): Ink => [
  ...box(x, y, w, h),
  ...hole(box(x + t, y + t, w - 2 * t, h - 2 * t)),
];
// one corner drawn four times, mirrored into place
const corners = (w: number, h: number, ink: Ink): Ink => [
  ...ink,
  ...put(ink, { x: w, turn: 180, flip: true }),
  ...put(ink, { y: h, flip: true }),
  ...put(ink, { x: w, y: h, turn: 180 }),
];
// a curl of a pen, closing in on its end
const curl = (
  x: number,
  y: number,
  r: number,
  from: number,
  turns: number,
  width: number,
  way = 1,
): Ink =>
  stroke(
    times(18, (i): Pt => {
      const t = i / 17;
      return spin(from + way * t * turns * 360, r * (1 - t * 0.82), x, y);
    }),
    (t) => width * (1 - t * 0.7),
  );
const flourish = (): Ink => [
  ...curl(150, 150, 95, 200, 1.15, 13, 1),
  ...stroke(
    bow([62, 118], [470, 46], 0.1, 8).map((l) => l.p),
    (t) => 13 * (1 - t) + 3,
  ),
  ...stroke(
    bow([118, 62], [46, 470], -0.1, 8).map((l) => l.p),
    (t) => 13 * (1 - t) + 3,
  ),
  ...curl(330, 108, 46, 190, 0.95, 9, 1),
  ...curl(108, 330, 46, 260, 0.95, 9, -1),
  ...oval(150, 150, 15),
  ...put(cutLeaf(30), { x: 225, y: 70, turn: 28, size: 0.7 }),
  ...put(cutLeaf(30), { x: 70, y: 225, turn: 62, size: 0.7, flip: true }),
];
const deco = (): Ink => [
  ...times(5, (i) =>
    stroke([[20, 20], spin(9 + i * 18, 250 - Math.abs(i - 2) * 26, 20, 20)], 6),
  ).flat(),
  ...times(3, (i) => {
    const r = 120 + i * 52;
    return stroke(
      times(7, (k): Pt => spin(k * 15, r, 20, 20)),
      6,
    );
  }).flat(),
];
const scallops = (w: number, h: number, step: number): Ink => {
  const [nx, ny] = [Math.round(w / step), Math.round(h / step)];
  const [sx, sy] = [w / nx, h / ny];
  return [
    ...times(nx + 1, (i) => [
      ...oval(i * sx, 0, step * 0.55),
      ...oval(i * sx, h, step * 0.55),
    ]).flat(),
    ...times(ny - 1, (i) => [
      ...oval(0, (i + 1) * sy, step * 0.55),
      ...oval(w, (i + 1) * sy, step * 0.55),
    ]).flat(),
  ];
};
const rough = (seed: number, w: number, h: number, inset: number, off: number, n = 12): Ink => {
  const d = dice(seed);
  const side = (a: Pt, b: Pt) =>
    times(
      n,
      (i): Pt => [
        a[0] + ((b[0] - a[0]) * i) / n + d.from(-off, off),
        a[1] + ((b[1] - a[1]) * i) / n + d.from(-off, off),
      ],
    );
  const c: Pt[] = [
    [inset, inset],
    [w - inset, inset],
    [w - inset, h - inset],
    [inset, h - inset],
  ];
  return round(
    c.flatMap((p, i) => side(p, c[(i + 1) % 4]!)),
    6,
  );
};
const rope = (w: number, h: number): Ink => {
  const loop = (x: number, y: number): Ink => [...ring(x, y, 34, 9), ...oval(x, y, 9)];
  const [nx, ny] = [Math.round((w - 120) / 52), Math.round((h - 120) / 52)];
  return [
    ...times(nx + 1, (i) =>
      [60 + ((w - 120) * i) / nx].flatMap((x) => [...loop(x, 60), ...loop(x, h - 60)]),
    ).flat(),
    ...times(ny - 1, (i) =>
      [60 + ((h - 120) * (i + 1)) / ny].flatMap((y) => [...loop(60, y), ...loop(w - 60, y)]),
    ).flat(),
  ];
};
const vines = (w: number, h: number): Ink => {
  const vine = (a: Pt, b: Pt, bend: number, every: number) =>
    branch(a, b, bend, {
      pick: () => cutLeaf(),
      every,
      size: (t) => 100 - 34 * t,
      bare: 0.02,
      thick: 6,
    });
  const D = printed(daisy(), "daisy");
  const sprig = branch([150, 160], [340, 300], 0.1, {
    pick: () => coin(),
    every: 4,
    size: () => 66,
    open: 60,
    thick: 4,
  });
  return corners(w, h, [
    ...put(D, { x: 100, y: 100, size: 1.7 }),
    ...put(D, { x: 218, y: 74, size: 0.95 }),
    ...put(D, { x: 74, y: 218, size: 0.95 }),
    ...vine([290, 84], [w / 2 - 20, 84], 0.03, 5),
    ...vine([84, 290], [84, h / 2 - 20], -0.03, 7),
    ...sprig,
  ]);
};

const art = (name: string, tags: string, w: number, h: number, ink: Ink): Art => ({
  name,
  tags,
  use: "frame",
  w,
  h,
  ink,
});
export const FRAMES: Art[] = [
  art("flourish frame", "border ornate vintage elegant wedding certificate menu", 1000, 1400, [
    ...corners(1000, 1400, flourish()),
    ...stroke(
      [
        [480, 40],
        [520, 40],
      ],
      4,
    ),
    ...times(2, (i) => box(480, 38 + i * 1320, 40, 5)).flat(),
    ...times(2, (i) => box(38 + i * 920, 480, 5, 440)).flat(),
  ]),
  art("certificate border", "border diploma award certificate formal guilloche", 1400, 1000, [
    ...rim(10, 10, 1380, 980, 8),
    ...rope(1400, 1000),
    ...rim(104, 104, 1192, 792, 6),
    ...rim(120, 120, 1160, 760, 2.5),
  ]),
  art("art deco frame", "border gatsby twenties luxury gold party invitation", 1000, 1400, [
    ...corners(1000, 1400, deco()),
    ...rim(20, 20, 960, 1360, 7),
    ...rim(44, 44, 912, 1312, 3),
  ]),
  art(
    "flower frame",
    "border floral botanical spring wedding birthday invitation",
    1000,
    1400,
    vines(1000, 1400),
  ),
  art("scalloped frame", "border lace cute baby cafe label", 1000, 1300, [
    ...put(scallops(900, 1200, 60), { x: 50, y: 50 }),
    ...box(50, 50, 900, 1200),
    ...hole(box(84, 84, 832, 1132)),
  ]),
  art("rough painted frame", "border brush paint hand made edge", 1000, 1300, [
    ...rough(4, 1000, 1300, 24, 13, 46),
    ...hole(rough(9, 1000, 1300, 104, 13, 40)),
  ]),
  {
    ...art(
      "rough painted block",
      "brush paint hand made background for words",
      1400,
      900,
      rough(6, 1400, 900, 26, 15, 44),
    ),
    use: "label behind words",
  },
  art("pencil frame", "border hand drawn sketch line doodle", 1000, 1000, [
    ...rough(12, 1000, 1000, 40, 5),
    ...hole(rough(13, 1000, 1000, 48, 5)),
    ...rough(15, 1000, 1000, 62, 6),
    ...hole(rough(16, 1000, 1000, 67, 6)),
  ]),
  art("cut corner frame", "border plaque label menu vintage", 1400, 1000, [
    ...[16, 44].flatMap((o, k) => {
      const [w, h, r, t] = [1400 - o, 1000 - o, 110, k ? 4 : 10];
      const edge = (i: number, q: number): Ink =>
        poly(
          ...([
            [o + i + q, o + i],
            [w - i - q, o + i],
            [w - i - q * 0.35, o + i + q * 0.35],
            [w - i, o + i + q],
            [w - i, h - i - q],
            [w - i - q * 0.35, h - i - q * 0.35],
            [w - i - q, h - i],
            [o + i + q, h - i],
            [o + i + q * 0.35, h - i - q * 0.35],
            [o + i, h - i - q],
            [o + i, o + i + q],
            [o + i + q * 0.35, o + i + q * 0.35],
          ] as Pt[]),
        );
      return [...edge(0, r), ...hole(edge(t, r - t * 0.4))];
    }),
  ]),
  art("arch window frame", "door portal romantic invitation", 900, 1300, [
    ...[0, 34, 52].flatMap((i, k): Ink => {
      const arch = (o: number): Ink => [
        {
          at: [o, 1300 - o],
          to: [
            [
              [o, 1300 - o],
              [o, 450],
              [o, 450],
            ],
            [
              [o, 200],
              [200, o],
              [450, o],
            ],
            [
              [700, o],
              [900 - o, 200],
              [900 - o, 450],
            ],
            [
              [900 - o, 450],
              [900 - o, 1300 - o],
              [900 - o, 1300 - o],
            ],
            [
              [900 - o, 1300 - o],
              [o, 1300 - o],
              [o, 1300 - o],
            ],
          ],
        },
      ];
      return [...arch(i), ...hole(arch(i + [12, 4, 4][k]!))];
    }),
  ]),
  art("sun mirror frame", "round rays boho gold photo", 1000, 1000, [
    ...times(48, (i) => {
      const deg = i * 7.5;
      return poly(
        spin(deg - 1.8, 300, 500, 500),
        spin(deg, i % 2 ? 480 : 420, 500, 500),
        spin(deg + 1.8, 300, 500, 500),
      );
    }).flat(),
    ...ring(500, 500, 318, 26),
  ]),
];
