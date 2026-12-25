import { type Ink, type Pt, put, spin } from "./pen.ts";
import { type Bloom, branch, peony, rose } from "./plants.ts";
import { arc, discs, twig, vine } from "./sprigs.ts";
import type { Art } from "./types.ts";

// what a part is, so one drawing can be printed in one colour or painted in several
type Role = "leaf" | "sprig" | "berry" | "back" | "front" | "heart" | "back2" | "front2" | "heart2";
type Part = [role: Role, ink: Ink];
type Paints = Record<Role, string>;

const paints = (leaf: string, sprig: string, berry: string, a: string[], b: string[]): Paints => ({
  leaf,
  sprig,
  berry,
  back: a[0]!,
  front: a[1]!,
  heart: a[2]!,
  back2: b[0]!,
  front2: b[1]!,
  heart2: b[2]!,
});
const LOOKS: [name: string, tags: string, p: Paints][] = [
  [
    "blush",
    "pink rose cream wedding soft romantic",
    paints(
      "#7d9471",
      "#a9bb9a",
      "#c98a74",
      ["#f0c3b8", "#e3a091", "#b5654f"],
      ["#fbf1e6", "#f1dcc6", "#d9a441"],
    ),
  ],
  [
    "terracotta",
    "orange rust autumn warm boho",
    paints(
      "#5f6b45",
      "#a39a5e",
      "#8c3b1f",
      ["#d9764a", "#b8552e", "#5a2413"],
      ["#f0c27b", "#e0a24d", "#7a3d1c"],
    ),
  ],
  [
    "cornflower",
    "blue yellow summer fresh cheerful",
    paints(
      "#3f7d5b",
      "#7fb08a",
      "#e4572e",
      ["#3d6fb6", "#274f8f", "#f4c542"],
      ["#fdf4dc", "#f6e6bb", "#f4a942"],
    ),
  ],
];

function bloom(b: Bloom, x: number, y: number, wide: number, turn = 0, second = false): Part[] {
  const at = { x, y, size: wide / 100, turn };
  const [back, front, heart] = second
    ? (["back2", "front2", "heart2"] as const)
    : (["back", "front", "heart"] as const);
  return [
    [back, put(b.back, at)],
    [front, put(b.front, at)],
    [heart, put(b.heart, at)],
  ];
}

function corner(): Part[] {
  return [
    ["sprig", discs([330, 150], [820, 210], -0.12, 9, 105)],
    ["sprig", discs([150, 330], [210, 820], 0.12, 9, 105)],
    ["leaf", vine([300, 110], [980, 60], 0.05, 11, 150, 0.12)],
    ["leaf", vine([110, 300], [60, 980], -0.05, 11, 150, 0.12)],
    ["berry", twig([330, 330], [560, 470], 0.1, 3, 90)],
    ["berry", twig([300, 350], [440, 600], -0.1, 3, 80)],
    ...bloom(peony(4), 205, 205, 330),
    ...bloom(rose(), 440, 130, 190, 20, true),
    ...bloom(rose(), 125, 440, 170, -15, true),
  ];
}
function swag(): Part[] {
  const half = (s: number): Part[] => {
    const x = (v: number) => 800 + s * v;
    return [
      ["sprig", discs([x(150), 200], [x(640), 330], s * 0.1, 9, 95)],
      ["leaf", vine([x(120), 180], [x(780), 170], s * 0.14, 12, 135, 0.12)],
      ["berry", twig([x(120), 250], [x(430), 390], s * 0.12, 4, 78)],
      ...bloom(rose(), x(185), 235, 170, s * 12, true),
    ];
  };
  return [...half(-1), ...half(1), ...bloom(peony(9), 800, 205, 290)];
}
function wreath(): Part[] {
  const parts: Part[] = [];
  for (const start of [0, 90, 180, 270]) {
    const [a, b, bend] = arc(start - 78, start + 8, 385);
    parts.push(["leaf", vine(a, b, bend, 9, 118, 0.05)]);
    const [c, d, bow2] = arc(start - 60, start + 2, 345);
    parts.push(["sprig", discs(c, d, bow2, 7, 72)]);
  }
  for (const [deg, wide] of [
    [118, 235],
    [-62, 235],
  ] as const) {
    const [x, y] = spin(deg, 385, 500, 500);
    parts.push(...bloom(peony(deg + 90), x, y, wide));
    for (const by of [-26, 25]) {
      const [x2, y2] = spin(deg + by, 385, 500, 500);
      parts.push(...bloom(rose(), x2, y2, 130, by, true));
    }
  }
  return parts;
}
function bunch(): Part[] {
  const stems = [-46, -30, -14, 0, 15, 31, 47];
  const foot: Pt = [500, 1120];
  const heads: [number, number, number, boolean][] = [
    [300, 420, 250, true],
    [500, 330, 330, false],
    [705, 420, 260, true],
    [395, 610, 270, false],
    [620, 610, 250, false],
    [180, 590, 170, true],
    [820, 610, 180, true],
  ];
  return [
    ...stems.map((deg, i): Part => {
      const [x, y] = spin(deg - 90, 930, 500, 1120);
      return i % 2
        ? ["sprig", discs([500, 800], [x, y], deg / 400, 8, 120)]
        : ["leaf", vine([500, 800], [x, y], deg / 300, 8, 175, 0.2)];
    }),
    ["berry", twig([500, 700], [905, 330], -0.1, 5, 90)],
    ["berry", twig([500, 700], [90, 380], 0.1, 5, 90)],
    ...stems.map(
      (deg): Part => [
        "leaf",
        branch([500 + deg * 1.2, 700], [500 - deg * 2.4, foot[1] + 60], 0, {
          pick: () => [],
          every: 0,
          size: () => 1,
          thick: 13,
          tip: false,
        }),
      ],
    ),
    ...heads.flatMap(([x, y, wide, second], i) =>
      bloom(second ? rose() : peony(i + 2), x, y, wide, i * 17, second),
    ),
  ];
}
const PAINTED: [
  name: string,
  tags: string,
  use: Art["use"],
  w: number,
  h: number,
  parts: Part[],
][] = [
  [
    "floral corner",
    "flower corner botanical invitation",
    "corner decoration",
    1000,
    1000,
    corner(),
  ],
  [
    "floral garland",
    "flower swag botanical border invitation header",
    "border or garland",
    1600,
    440,
    swag(),
  ],
  [
    "floral wreath",
    "flower circle round botanical invitation",
    "wreath around words",
    1000,
    1000,
    wreath(),
  ],
  [
    "flower bouquet",
    "flower bunch gift birthday mothers day",
    "spot illustration",
    1000,
    1200,
    bunch(),
  ],
];

export const FLORALS: Art[] = PAINTED.flatMap(([name, tags, use, w, h, parts]) =>
  LOOKS.map(
    ([look, more, p]): Art => ({
      name: `${name} ${look}`,
      tags: `${tags} ${more}`,
      use,
      w,
      h,
      paint: parts.filter(([, i]) => i.length).map(([role, i]) => [p[role], i]),
    }),
  ),
);
