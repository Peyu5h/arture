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
import { branch, coin, cutLeaf, daisy, leaf, printed } from "./plants.ts";
import type { Art } from "./types.ts";

const [W, H] = [1200, 1200];
const wedge = (deg: number, wide: number, r: number, x: number, y: number): Ink =>
  poly([x, y], spin(deg, r, x, y), spin(deg + wide, r, x, y));
const rays = (x: number, y: number, n: number): Ink =>
  times(n, (i) => wedge((i * 360) / n, 180 / n, 1900, x, y)).flat();
const groovy = (x: number, y: number, n: number): Ink =>
  times(n, (i) => {
    const edge = (deg: number): Pt[] =>
      times(9, (k) => spin(deg + Math.sin((k / 8) * 5.2) * 13, 40 + k * 118, x, y));
    const a = (i * 360) / n;
    return round([...edge(a), ...edge(a + 180 / n).reverse()], 6);
  }).flat();
const scatter = (
  seed: number,
  n: number,
  gap: number,
  make: (d: ReturnType<typeof dice>, i: number) => Ink,
): Ink => {
  const d = dice(seed);
  const spots: Pt[] = [];
  for (let i = 0; i < n * 30 && spots.length < n; i++) {
    const p: Pt = [d.from(0, W), d.from(0, H)];
    // they wrap round the edges, so the pattern looks cut from a larger sheet
    if (spots.every((q) => Math.hypot(p[0] - q[0], p[1] - q[1]) > gap)) spots.push(p);
  }
  return spots.flatMap(([x, y], i) => put(make(d, i), { x, y, turn: d.from(0, 360) }));
};
const specks = (seed: number, n: number, small: number, big: number): Ink => {
  const d = dice(seed);
  return times(n, () => {
    const r = small + (big - small) * d.next() ** 5;
    const [x, y] = [d.from(0, W), d.from(0, H)];
    return poly(
      [x - r, y],
      [x, y - r * d.from(0.6, 1.3)],
      [x + r * d.from(0.7, 1.3), y],
      [x, y + r],
    );
  }).flat();
};
const DAISY = printed(daisy(9, 17), "daisy");
const heart: Ink = [
  {
    at: [0, 34],
    to: [
      [
        [-60, -8],
        [-34, -52],
        [0, -20],
      ],
      [
        [34, -52],
        [60, -8],
        [0, 34],
      ],
    ],
  },
];
const flake: Ink = times(6, (i) =>
  put(
    [
      ...box(0, -2.5, 46, 5),
      ...put(box(0, -2, 15, 4), { x: 26, turn: 55 }),
      ...put(box(0, -2, 15, 4), { x: 26, turn: -55 }),
    ],
    { turn: i * 60 },
  ),
).flat();
const every = (
  nx: number,
  ny: number,
  make: (x: number, y: number, i: number, j: number) => Ink,
): Ink => times(ny, (j) => times(nx, (i) => make((i * W) / nx, (j * H) / ny, i, j)).flat()).flat();
const line = (y: number, wob: number, n: number, seed: number): Pt[] => {
  const d = dice(seed);
  return times(n, (i): Pt => [(i * W) / (n - 1), y + d.from(-wob, wob)]);
};

const art = (
  name: string,
  tags: string,
  ink: Ink,
  use: Art["use"] = "background texture",
): Art => ({ name, tags, use, w: W, h: H, ink });
export const TEXTURES: Art[] = [
  art("sunburst full", "rays sun retro comic sale background circus", rays(600, 600, 24)),
  art("sunburst from below", "rays sun rising retro background poster", rays(600, 1200, 40)),
  art("sunburst from corner", "rays sun retro background corner", rays(0, 0, 44)),
  art(
    "groovy sunburst",
    "rays wavy seventies hippie psychedelic retro background",
    groovy(600, 600, 14),
  ),
  art("paper grain", "noise dust old print texture grunge fine", specks(5, 1000, 1, 6)),
  art(
    "paint speckle",
    "splatter ink dots spray egg texture",
    specks(9, 420, 2, 22).concat(scatter(4, 46, 60, (d) => oval(0, 0, d.from(4, 12)))),
  ),
  art(
    "halftone corner",
    "dots comic pop print fade gradient",
    every(34, 34, (x, y) => {
      const r = 21 * Math.max(0, 1 - Math.hypot(x, y) / 1050);
      return r > 1.5 ? oval(x + 17, y + 17, r) : [];
    }),
    "corner decoration",
  ),
  art(
    "halftone wave",
    "dots print fade gradient sea",
    every(40, 40, (x, y) => {
      const r = 14 * Math.max(0, (y - 560 - Math.sin(x / 190) * 150) / 640) ** 0.6;
      return r > 1 ? oval(x + 15, y + 15, r) : [];
    }),
  ),
  art(
    "pencil hatching",
    "sketch lines hand drawn shade diagonal",
    times(46, (i) => {
      const d = dice(i + 2);
      const x = -420 + i * 38;
      return stroke(
        [
          [x + d.from(-9, 9), d.from(150, 280)],
          [x + 210 + d.from(-9, 9), 620],
          [x + 420 + d.from(-9, 9), d.from(900, 1060)],
        ],
        (t) => 6 * Math.sin(Math.PI * t) + 1.5,
      );
    }).flat(),
  ),
  art("notebook lines", "ruled paper school writing letter", [
    ...times(17, (i) => box(0, 90 + i * 66, W, 3)).flat(),
    ...box(130, 0, 4, H),
  ]),
  art("graph paper", "grid squares school maths plan architecture", [
    ...times(25, (i) => box(i * 50 - 1, 0, i % 5 ? 1.5 : 4, H)).flat(),
    ...times(25, (i) => box(0, i * 50 - 1, W, i % 5 ? 1.5 : 4)).flat(),
  ]),
  art(
    "scattered leaves",
    "leaf botanical pattern nature wrapping paper",
    scatter(7, 62, 128, (d, i) =>
      i % 3
        ? put(cutLeaf(26), { x: -50, size: d.from(0.9, 1.25) })
        : put(
            branch([0, 0], [120, 0], 0.1, {
              pick: () => coin(),
              every: 5,
              size: () => 34,
              thick: 4,
            }),
            { x: -60 },
          ),
    ),
  ),
  art(
    "scattered daisies",
    "flower floral pattern spring summer kids wrapping paper",
    scatter(12, 58, 130, (d) => put(DAISY, { size: d.from(0.7, 1.25) })),
  ),
  art(
    "scattered hearts",
    "love valentine romantic pattern wedding",
    scatter(15, 80, 104, (d) => put(heart, { size: d.from(0.45, 1.05) })),
  ),
  art(
    "falling snow",
    "winter christmas snowflake pattern cold",
    scatter(18, 90, 88, (d, i) =>
      i % 3 ? oval(0, 0, d.from(4, 11)) : put(flake, { size: d.from(0.6, 1.15) }),
    ),
  ),
  art(
    "memphis shapes",
    "eighties retro geometric pattern fun colourful party",
    scatter(21, 74, 116, (_, i) =>
      [
        () => ring(0, 0, 30, 9),
        () =>
          stroke(
            times(6, (k): Pt => [k * 20 - 50, k % 2 ? 14 : -14]),
            9,
          ),
        () => [
          ...poly([-30, 24], [30, 24], [0, -30]),
          ...hole(poly([-15, 15], [15, 15], [0, -12])),
        ],
        () => times(9, (k) => oval((k % 3) * 20 - 20, Math.floor(k / 3) * 20 - 20, 4.5)).flat(),
        () => [...box(-28, -5, 56, 10), ...box(-5, -28, 10, 23), ...box(-5, 5, 10, 23)],
      ][i % 5]!(),
    ),
  ),
  art(
    "herringbone",
    "zigzag wood floor fabric pattern",
    every(10, 15, (x, y) => [
      ...poly([x, y + 60], [x + 56, y], [x + 56, y + 38], [x, y + 98]),
      ...poly([x + 64, y], [x + 120, y + 60], [x + 120, y + 98], [x + 64, y + 38]),
    ]),
  ),
  art(
    "honeycomb",
    "hexagon bee honey tech pattern",
    every(12, 14, (x, y, _, j) => {
      const [cx, cy] = [x + (j % 2 ? 50 : 0), y + 43];
      const hex = (r: number): Ink => poly(...times(6, (k) => spin(k * 60 + 30, r, cx, cy)));
      return [...hex(58.5), ...hole(hex(50))];
    }),
  ),
  art(
    "brick wall",
    "bricks wall loft street industrial pattern",
    every(8, 20, (x, y, _, j) => box(x - (j % 2 ? 75 : 0), y, 142, 52)).concat(
      times(10, (j) => box(1125, j * 120 + 60, 75, 52)).flat(),
    ),
  ),
  art("gingham", "checked tablecloth picnic kitchen country pattern", [
    ...times(10, (i) => box(i * 120, 0, 60, H)).flat(),
    ...times(10, (j) => times(10, (i) => box(i * 120 + 60, j * 120, 60, 60)).flat()).flat(),
  ]),
  art(
    "lattice tiles",
    "moroccan trellis quatrefoil bathroom pattern elegant",
    every(8, 8, (x, y) => {
      const q = (o: number): Ink => {
        const [cx, cy, r] = [x + 75, y + 75, 75 - o];
        return round(
          [
            [cx, cy - r],
            [cx + r * 0.36, cy - r * 0.36],
            [cx + r, cy],
            [cx + r * 0.36, cy + r * 0.36],
            [cx, cy + r],
            [cx - r * 0.36, cy + r * 0.36],
            [cx - r, cy],
            [cx - r * 0.36, cy - r * 0.36],
          ],
          5,
        );
      };
      return [...q(0), ...hole(q(9))];
    }),
  ),
  art(
    "basket weave",
    "straw bamboo craft fabric pattern",
    every(10, 10, (x, y, i, j) =>
      times(3, (k) =>
        (i + j) % 2 ? box(x + 6, y + 8 + k * 38, 108, 28) : box(x + 8 + k * 38, y + 6, 28, 108),
      ).flat(),
    ),
  ),
  art(
    "wood grain",
    "timber plank rustic table natural",
    times(30, (i) =>
      stroke(line(20 + i * 40, 9, 9, i + 3), (t) => 3 + 5 * Math.abs(Math.sin(t * 7 + i))),
    )
      .flat()
      .concat(
        ring(420, 540, 60, 6),
        ring(420, 540, 34, 5),
        ring(860, 860, 48, 6),
        oval(860, 860, 14),
      ),
  ),
  art(
    "marble veins",
    "stone luxury elegant crack natural",
    times(11, (i) => {
      const d = dice(i + 60);
      let [x, y] = [-560 + i * 165 + d.from(-40, 40), -20];
      return stroke(
        times(15, (): Pt => {
          x += d.from(-30, 110);
          y += d.from(50, 125);
          return [x, y];
        }),
        (t) => 1.5 + 8 * Math.abs(Math.sin(t * 5 + i)) ** 3,
      );
    }).flat(),
  ),
  art(
    "sea lines",
    "waves water ocean japanese calm pattern",
    times(20, (j) =>
      stroke(
        times(25, (i): Pt => [i * 50, 40 + j * 60 + Math.sin(i * 0.9 + j * 0.8) * (14 + j * 0.6)]),
        5,
      ),
    ).flat(),
  ),
  art(
    "dry brush strokes",
    "paint brush background artistic rough",
    times(9, (i) => {
      const d = dice(i + 30);
      const y = 90 + i * 128;
      return times(7, (k) =>
        stroke(
          bow(
            [d.from(10, 120), y + k * 15 - 45],
            [W - d.from(10, 190), y + k * 15 - 45 + d.from(-14, 14)],
            d.from(-0.02, 0.02),
            8,
          ).map((l) => l.p),
          (t) => d.from(9, 17) * Math.min(1, (1 - t) * 4 + 0.15),
        ),
      );
    }).flat(2),
  ),
  art("rain lines", "weather monsoon water falling diagonal", scatterRain()),
  art(
    "palm shadows",
    "leaf tropical summer shade beach",
    [0, 1, 2].flatMap((i) =>
      put(frond(), {
        x: [-60, 1250, 330][i]!,
        y: [120, 60, 1260][i]!,
        turn: [18, 138, -58][i]!,
        size: [0.78, 0.8, 0.8][i]!,
      }),
    ),
    "background scene",
  ),
];
function scatterRain(): Ink {
  const d = dice(77);
  return times(120, () => {
    const [x, y, l] = [d.from(0, W + 200), d.from(-60, H), d.from(40, 130)];
    return stroke(
      [
        [x, y],
        [x - l * 0.16, y + l / 2],
        [x - l * 0.32, y + l],
      ],
      (t) => 2 + 4 * t,
    );
  }).flat();
}
function frond(): Ink {
  const spine = bow([0, 0], [900, 0], 0.16, 40);
  return [
    ...stroke(
      spine.filter((_, i) => i % 8 === 0).map((l) => l.p),
      (t) => 14 - 10 * t,
    ),
    ...times(38, (i) => {
      const { p, turn, t } = spine[3 + (i >> 1) * 2]!;
      const side = i % 2 ? 1 : -1;
      return put(leaf(9), {
        x: p[0],
        y: p[1],
        turn: turn + side * (58 - 30 * t),
        size: 3.3 * Math.sin(Math.PI * (0.2 + 0.72 * t)),
        flip: side > 0,
      });
    }).flat(),
  ];
}
