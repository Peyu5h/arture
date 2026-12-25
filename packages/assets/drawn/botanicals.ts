import { bow, dice, type Ink, oval, type Pt, put, spin, times } from "./pen.ts";
import { branch, coin, daisy, leaf, printed, rose } from "./plants.ts";
import { arc, discs, twig, vine } from "./sprigs.ts";
import type { Art } from "./types.ts";

// the same plants in one colour. nothing lies over anything else, so it prints like a stamp
const ink = (...parts: Ink[]) => parts.flat();
const at = (b: Ink, x: number, y: number, wide: number, turn = 0) =>
  put(b, { x, y, size: wide / 100, turn });
const DAISY = printed(daisy(), "daisy");
const ROSE = printed(rose(), "rose");
const wheel = (n: number, r: number, make: (i: number) => Ink, size = 1) =>
  times(n, (i) => {
    const deg = (i * 360) / n;
    const [x, y] = spin(deg, r, 500, 500);
    return put(make(i), { x, y, turn: deg + 90, size });
  }).flat();
const laurel = (s: number, every = 13, size = 125): Ink => {
  const line = bow([500 + s * 40, 940], [500 + s * 250, 90], s * -0.62, 60);
  const d = dice(5);
  return ink(
    ...times(every, (i) => {
      const { p, turn } = line[Math.round((0.06 + (0.95 * i) / every) * 60)]!;
      const grown = size * (1 - Math.abs(i / every - 0.45) * 0.55) * d.from(0.96, 1.04);
      return [-1, 1].flatMap((side) =>
        put(leaf(24), {
          x: p[0],
          y: p[1],
          turn: turn + side * 34,
          size: grown / 100,
          flip: side > 0,
        }),
      );
    }),
    branch([500 + s * 40, 940], [500 + s * 250, 90], s * -0.62, {
      pick: () => leaf(24),
      every: 0,
      size: () => size * 0.8,
      thick: 9,
    }),
  );
};
export const BOTANICALS: Art[] = [
  {
    name: "leafy corner",
    tags: "leaf branch botanical green invitation wedding",
    use: "corner decoration",
    w: 1000,
    h: 1000,
    ink: ink(
      vine([20, 20], [980, 70], -0.06, 15, 165, 0.03),
      vine([20, 30], [70, 980], 0.06, 15, 165, 0.03),
      discs([120, 150], [560, 400], 0.12, 7, 110),
      twig([130, 160], [380, 600], -0.12, 4, 95),
    ),
  },
  {
    name: "daisy corner",
    tags: "flower daisy spring garden kids",
    use: "corner decoration",
    w: 1000,
    h: 1000,
    ink: ink(
      at(DAISY, 190, 190, 340),
      at(DAISY, 470, 120, 200, 10),
      at(DAISY, 120, 470, 210, 20),
      at(DAISY, 420, 400, 150, 5),
      vine([590, 100], [980, 60], 0.05, 7, 130, 0.02),
      vine([100, 600], [60, 980], -0.05, 7, 130, 0.02),
      twig([500, 480], [690, 640], 0.1, 2, 90),
    ),
  },
  {
    name: "wild rose corner",
    tags: "flower rose wedding romantic botanical",
    use: "corner decoration",
    w: 1000,
    h: 1000,
    ink: ink(
      at(ROSE, 210, 210, 360),
      at(ROSE, 505, 140, 210, 30),
      at(ROSE, 140, 505, 210, -20),
      vine([630, 110], [980, 70], 0.06, 6, 150, 0.02),
      vine([110, 630], [70, 980], -0.06, 6, 150, 0.02),
      discs([390, 390], [700, 560], -0.1, 5, 105),
      discs([350, 420], [520, 760], 0.1, 5, 105),
    ),
  },
  {
    name: "laurel wreath",
    tags: "award winner victory branch leaf honour",
    use: "wreath around words",
    w: 1000,
    h: 1000,
    ink: ink(laurel(-1), laurel(1)),
  },
  {
    name: "leaf wreath",
    tags: "leaf circle round botanical logo invitation",
    use: "wreath around words",
    w: 1000,
    h: 1000,
    ink: ink(
      ...[0, 90, 180, 270].map((deg) => {
        const [a, b, bend] = arc(deg, deg + 82, 410);
        return vine(a, b, bend, 11, 150, 0.03);
      }),
    ),
  },
  {
    name: "daisy wreath",
    tags: "flower circle round spring birthday baby",
    use: "wreath around words",
    w: 1000,
    h: 1000,
    ink: ink(
      wheel(12, 410, (i) => put(DAISY, { size: i % 2 ? 1.1 : 1.7 })),
      ...times(12, (i) =>
        [-1, 1].flatMap((side) => {
          const [x, y] = spin(i * 30 + 13, 410 + side * 8, 500, 500);
          return put(leaf(24), {
            x,
            y,
            turn: i * 30 + 103 + side * 35,
            size: 0.62,
            flip: side > 0,
          });
        }),
      ),
    ),
  },
  {
    name: "leaf garland",
    tags: "leaf branch swag botanical header line",
    use: "border or garland",
    w: 1600,
    h: 360,
    ink: ink(
      vine([780, 150], [20, 210], 0.14, 15, 150, 0.04),
      vine([820, 150], [1580, 210], -0.14, 15, 150, 0.04),
      at(ROSE, 800, 150, 150),
      twig([770, 235], [420, 315], 0.1, 4, 70),
      twig([830, 235], [1180, 315], -0.1, 4, 70),
    ),
  },
  {
    name: "meadow border",
    tags: "flower grass spring garden bottom edge row",
    use: "border or garland",
    w: 1600,
    h: 420,
    ink: ink(
      ...times(23, (i) => {
        const d = dice(i + 40);
        const x = 35 + i * 69 + d.from(-14, 14);
        const tall = d.from(120, 350);
        const top: Pt = [x + d.from(-30, 30), 420 - tall];
        const kind = i % 4;
        const head =
          kind === 0
            ? at(DAISY, top[0], top[1] + 10, d.from(95, 135), d.from(0, 30))
            : kind === 2
              ? at(ROSE, top[0], top[1] + 10, d.from(80, 105), d.from(0, 40))
              : [];
        const from: Pt = [x, 425];
        const to: Pt = kind % 2 ? top : [top[0], top[1] + 60];
        return ink(
          kind === 1
            ? discs(from, to, d.from(-0.15, 0.15), 7, 62)
            : branch(from, to, d.from(-0.15, 0.15), {
                pick: () => leaf(20),
                every: kind === 3 ? 9 : 3,
                size: () => 62,
                thick: 7,
                tip: kind === 3,
                bare: 0.1,
              }),
          head,
        );
      }),
    ),
  },
  {
    name: "olive branch",
    tags: "leaf branch peace mediterranean minimal",
    use: "spot illustration",
    w: 1000,
    h: 420,
    ink: ink(
      branch([30, 330], [960, 90], 0.12, {
        pick: (i) => (i % 5 === 3 ? [...oval(38, 0, 26, 17)] : leaf(17)),
        every: 17,
        size: (t) => 215 * (1 - t * 0.35),
        open: 40,
        thick: 11,
        bare: 0.08,
      }),
    ),
  },
  {
    name: "eucalyptus branch",
    tags: "leaf branch round wedding greenery",
    use: "spot illustration",
    w: 1000,
    h: 460,
    ink: ink(
      branch([30, 380], [950, 110], 0.14, {
        pick: () => coin(),
        every: 14,
        size: (t) => 175 * (1 - t * 0.5),
        open: 66,
        thick: 9,
        bare: 0.08,
      }),
    ),
  },
  {
    name: "fern leaf",
    tags: "leaf forest botanical nature green",
    use: "spot illustration",
    w: 1000,
    h: 480,
    ink: ink(
      ...[-1, 1].map((side) =>
        ink(
          ...times(20, (i) => {
            const line = bow([20, 260], [980, 240], 0.06, 60);
            const t = 0.1 + (0.88 * i) / 20;
            const { p, turn } = line[Math.round(t * 60)]!;
            return put(leaf(10), {
              x: p[0],
              y: p[1],
              turn: turn + side * 62,
              size: (235 * Math.sin(Math.PI * (0.16 + t * 0.82)) + 18) / 100,
              flip: side > 0,
            });
          }),
        ),
      ),
      branch([20, 260], [980, 240], 0.06, {
        pick: () => leaf(13),
        every: 0,
        size: () => 40,
        thick: 10,
      }),
    ),
  },
  {
    name: "wheat ear",
    tags: "harvest bread bakery grain farm autumn",
    use: "spot illustration",
    w: 1000,
    h: 300,
    ink: ink(
      branch([20, 200], [930, 130], 0.05, {
        pick: () => leaf(24),
        every: 16,
        size: () => 92,
        open: 34,
        thick: 8,
        bare: 0.4,
      }),
    ),
  },
];
