import {
  bow,
  box,
  dice,
  type Ink,
  oval,
  type Pt,
  poly,
  put,
  round,
  spin,
  stroke,
  times,
} from "./pen.ts";

export type Paint = [string, Ink][];
const STRING = "#6b5d4f";

const swing = (w: number, y: number, dip: number, n: number) =>
  bow([0, y], [w, y], (-dip * 2) / w, n);
const flag = (wide: number, tall: number): Ink => poly([-wide / 2, 0], [wide / 2, 0], [0, tall]);

export function bunting(c: string[]): Paint {
  const rows: Paint = [];
  for (const [y, dip, off] of [
    [20, 210, 0],
    [40, 70, 2],
  ] as const) {
    const line = swing(1600, y, dip, 40);
    rows.push([
      STRING,
      stroke(
        line.filter((_, i) => i % 4 === 0).map((l) => l.p),
        5,
      ),
    ]);
    for (let i = 1; i < 14; i++) {
      const { p, turn } = line[Math.round((i / 14) * 40)]!;
      rows.push([c[(i + off) % c.length]!, put(flag(92, 118), { x: p[0], y: p[1], turn })]);
    }
  }
  return rows;
}
export function lights(c: string[]): Paint {
  const line = [
    ...swing(800, 30, 170, 24),
    ...swing(800, 30, 170, 24).map((l) => ({ ...l, p: [l.p[0] + 800, l.p[1]] as Pt })),
  ];
  const out: Paint = [
    [
      STRING,
      stroke(
        line.filter((_, i) => i % 3 === 0).map((l) => l.p),
        6,
      ),
    ],
  ];
  line.forEach(({ p }, i) => {
    if (i % 4 !== 2) return;
    out.push([STRING, box(p[0] - 9, p[1] - 2, 18, 22)]);
    out.push([
      c[(i / 2) % c.length]!,
      round(
        [
          [p[0], p[1] + 16],
          [p[0] + 24, p[1] + 46],
          [p[0], p[1] + 82],
          [p[0] - 24, p[1] + 46],
        ],
        5,
      ),
    ]);
  });
  return out;
}

const balloon = (x: number, y: number, r: number, colour: string, foot?: Pt): Paint => [
  ...(foot
    ? ([
        [
          STRING,
          stroke([[x, y + r * 1.25], [(x + foot[0]) / 2 + r * 0.25, (y + foot[1]) / 2], foot], 4),
        ],
      ] as Paint)
    : []),
  [
    colour,
    [
      ...round(
        [
          [x, y - r * 1.12],
          [x + r, y - r * 0.25],
          [x + r * 0.55, y + r * 0.8],
          [x, y + r * 1.16],
          [x - r * 0.55, y + r * 0.8],
          [x - r, y - r * 0.25],
        ],
        5.2,
      ),
      ...poly([x, y + r * 1.08], [x + r * 0.13, y + r * 1.3], [x - r * 0.13, y + r * 1.3]),
    ],
  ],
  ["#ffffff66", put(oval(0, 0, r * 0.12, r * 0.3), { x: x - r * 0.48, y: y - r * 0.45, turn: 28 })],
];
export const balloons = (c: string[]): Paint =>
  (
    [
      [300, 330, 150, 1],
      [700, 300, 160, 2],
      [505, 210, 170, 0],
      [400, 545, 145, 3],
      [625, 540, 150, 4],
    ] as const
  ).flatMap(([x, y, r, k]) => balloon(x, y, r, c[k]!, [500, 1160]));
export function arch(c: string[]): Paint {
  const d = dice(11);
  const spots = times(64, (i) => {
    const deg = 172 + (196 * i) / 63;
    const [x, y] = spin(deg, 640 + d.from(-46, 46), 800, 800);
    return { x, y: deg < 180 || deg > 360 ? y + 60 : y, r: d.from(38, 92), c: d.of(c) };
  }).sort((a, b) => a.r - b.r);
  return spots.flatMap(({ x, y, r, c: colour }) => balloon(x, y, r, colour));
}

const scrap = (d: ReturnType<typeof dice>, size: number): Ink => {
  const kind = d.next();
  if (kind < 0.35) return box(-size / 2, -size / 4, size, size / 2);
  if (kind < 0.6) return oval(0, 0, size * 0.32);
  if (kind < 0.8) return poly([-size / 2, size / 3], [size / 2, size / 3], [0, -size / 2]);
  return stroke(
    times(5, (i): Pt => [(i - 2) * size * 0.42, i % 2 ? size * 0.28 : -size * 0.28]),
    size * 0.2,
  );
};
export function confetti(
  c: string[],
  w: number,
  h: number,
  n: number,
  fall: (x: number, y: number) => number,
): Paint {
  const d = dice(23);
  const out: Paint = c.map((colour) => [colour, []]);
  for (let i = 0; i < n * 3 && n > 0; i++) {
    const [x, y] = [d.next(), d.next()];
    if (d.next() > fall(x, y)) continue;
    out[Math.floor(d.next() * c.length)]![1].push(
      ...put(scrap(d, d.from(20, 40)), { x: x * w, y: y * h, turn: d.from(0, 180) }),
    );
  }
  return out;
}

export const burst = (x: number, y: number, r: number, n: number, seed: number): Ink => {
  const d = dice(seed);
  return times(n, (i) => {
    const deg = (i * 360) / n;
    const far = r * (i % 2 ? 1 : 0.7) * d.from(0.92, 1.05);
    return [
      ...stroke(
        [spin(deg, r * 0.24, x, y), spin(deg, far * 0.6, x, y), spin(deg, far, x, y)],
        (t) => 4 + 7 * t,
      ),
      ...oval(...spin(deg, far + 20, x, y), 8),
    ];
  }).flat();
};
export const gift = (c: string[]): Paint => [
  [c[0]!, box(170, 420, 660, 520)],
  [c[4]!, box(120, 330, 760, 130)],
  [c[1]!, box(440, 330, 120, 610)],
  [
    c[1]!,
    [
      ...round(
        [
          [500, 325],
          [380, 190],
          [250, 170],
          [235, 270],
          [350, 330],
        ],
        5,
      ),
      ...round(
        [
          [500, 325],
          [620, 190],
          [750, 170],
          [765, 270],
          [650, 330],
        ],
        5,
      ),
    ],
  ],
  [c[4]!, [...oval(330, 255, 42, 26), ...oval(670, 255, 42, 26)]],
];
export const cake = (c: string[]): Paint => [
  ["#efe3d2", oval(500, 930, 430, 46)],
  [c[3]!, box(170, 640, 660, 280)],
  [c[1]!, box(270, 400, 460, 240)],
  ["#fffaf0", [...drip(170, 640, 660, 9), ...drip(270, 400, 460, 7)]],
  [c[0]!, times(6, (i) => oval(235 + i * 106, 820, 20)).flat()],
  [c[2]!, times(5, (i) => oval(320 + i * 90, 560, 15)).flat()],
  [c[4]!, times(3, (i) => box(385 + i * 100, 270, 26, 130)).flat()],
  [
    c[1]!,
    times(3, (i) =>
      round(
        [
          [398 + i * 100, 180],
          [418 + i * 100, 232],
          [398 + i * 100, 262],
          [378 + i * 100, 232],
        ],
        5,
      ),
    ).flat(),
  ],
];
function drip(x: number, y: number, w: number, n: number): Ink {
  const step = w / n;
  return times(n, (i) => {
    const long = [62, 96, 48, 80][i % 4]!;
    return [
      ...box(x + i * step, y - 8, step + 1, 34),
      ...round(
        [
          [x + i * step + 4, y],
          [x + (i + 1) * step - 4, y],
          [x + (i + 0.86) * step, y + long],
          [x + (i + 0.5) * step, y + long + 16],
          [x + (i + 0.14) * step, y + long],
        ],
        6,
      ),
    ];
  }).flat();
}
