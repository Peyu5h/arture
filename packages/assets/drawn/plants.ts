import { bow, dice, hole, type Ink, oval, type Pt, put, spin, stroke, times } from "./pen.ts";

// leaves and flowers grow from 0,0 to the right, 100 long
export const leaf = (wide = 26): Ink => [
  {
    at: [0, 0],
    to: [
      [
        [22, -wide],
        [62, -wide * 1.05],
        [100, 0],
      ],
      [
        [62, wide * 0.8],
        [24, wide * 0.9],
        [0, 0],
      ],
    ],
  },
];
// two halves with light between them, as cut in lino
export const cutLeaf = (wide = 28): Ink => [
  {
    at: [4, -2],
    to: [
      [
        [24, -wide],
        [66, -wide * 1.05],
        [100, 0],
      ],
      [
        [70, -5],
        [36, -4],
        [4, -2],
      ],
    ],
  },
  {
    at: [6, 3],
    to: [
      [
        [36, 1.5],
        [68, 1],
        [97, 3],
      ],
      [
        [64, wide * 0.95],
        [26, wide * 0.9],
        [6, 3],
      ],
    ],
  },
];
export const coin = (): Ink => [
  {
    at: [0, 0],
    to: [
      [
        [10, -10],
        [18, -36],
        [52, -36],
      ],
      [
        [84, -36],
        [92, -12],
        [92, 0],
      ],
      [
        [92, 14],
        [82, 36],
        [52, 36],
      ],
      [
        [20, 36],
        [10, 12],
        [0, 0],
      ],
    ],
  },
];
export const berries = (n = 3): Ink =>
  times(n, (i) => {
    const turn = (i - (n - 1) / 2) * 34;
    const end = spin(turn, 72 - Math.abs(turn) * 0.3);
    return [...stroke([[0, 0], end], 5), ...oval(end[0], end[1], 14)];
  }).flat();

type Grow = {
  pick: (i: number, t: number) => Ink;
  every: number;
  size: (t: number) => number;
  open?: number;
  thick?: number;
  // leave this much of the stem bare at its start
  bare?: number;
  tip?: boolean;
};
// leaves in turn along a stem
export function branch(from: Pt, to: Pt, bend: number, g: Grow): Ink {
  const { pick, every, size, open = 48, thick = 7, bare = 0.12, tip = true } = g;
  const line = bow(from, to, bend, 60);
  const at = (t: number) => line[Math.round(t * 60)]!;
  const out = stroke(
    line.filter((_, i) => i % 10 === 0).map((l) => l.p),
    (t) => thick * (1 - t * 0.75),
  );
  for (let i = 0; i < every; i++) {
    const t = bare + ((1 - bare) * (i + 0.3)) / every;
    const { p, turn } = at(t);
    const side = i % 2 ? 1 : -1;
    const lean = open * (1 - t * 0.35);
    out.push(
      ...put(pick(i, t), {
        x: p[0],
        y: p[1],
        turn: turn + side * lean,
        size: size(t) / 100,
        flip: side > 0,
      }),
    );
  }
  const end = at(1);
  if (tip)
    out.push(
      ...put(pick(every, 1), { x: end.p[0], y: end.p[1], turn: end.turn, size: size(1) / 100 }),
    );
  return out;
}

export type Bloom = { back: Ink; front: Ink; heart: Ink };
// a flower 100 wide around 0,0: petals behind, petals in front, and its middle
export function daisy(n = 12, wide = 15): Bloom {
  const petal: Ink = [
    {
      at: [13, 0],
      to: [
        [
          [20, -wide * 0.9],
          [44, -wide],
          [50, 0],
        ],
        [
          [44, wide],
          [20, wide * 0.9],
          [13, 0],
        ],
      ],
    },
  ];
  return {
    back: times(n, (i) => put(petal, { turn: (i * 360) / n })).flat(),
    front: [],
    heart: oval(0, 0, 11),
  };
}
// five broad petals with a notch, like a wild rose
export function rose(n = 5): Bloom {
  const petal: Ink = [
    {
      at: [6, 0],
      to: [
        [
          [6, -20],
          [28, -36],
          [44, -24],
        ],
        [
          [54, -16],
          [50, -6],
          [46, 0],
        ],
        [
          [50, 6],
          [54, 16],
          [44, 24],
        ],
        [
          [28, 36],
          [6, 20],
          [6, 0],
        ],
      ],
    },
  ];
  const inner = put(petal, { size: 0.62 });
  return {
    back: times(n, (i) => put(petal, { turn: (i * 360) / n - 90 })).flat(),
    front: times(n, (i) => put(inner, { turn: ((i + 0.5) * 360) / n - 90 })).flat(),
    heart: [
      ...oval(0, 0, 7),
      ...times(7, (i) => {
        const [x, y] = spin(i * 51.4, 13);
        return oval(x, y, 2);
      }).flat(),
    ],
  };
}
// rings of petals closing in, for a full garden flower
export function peony(seed = 3): Bloom {
  const d = dice(seed);
  const ruffle = (r: number, n: number, off: number) =>
    times(n, (i) => {
      const [x, y] = spin(((i + off) * 360) / n, r * 0.62);
      return put(oval(0, 0, r * d.from(0.4, 0.48), r * d.from(0.5, 0.6)), {
        x,
        y,
        turn: ((i + off) * 360) / n,
      });
    }).flat();
  return {
    back: ruffle(50, 8, 0),
    front: ruffle(33, 7, 0.4),
    heart: [...ruffle(17, 5, 0.1), ...oval(0, 0, 8)],
  };
}
// in one colour, the parts are kept apart by thin light lines
export function printed(b: Bloom, kind: "daisy" | "rose"): Ink {
  if (kind === "daisy") return [...b.back, ...b.heart];
  return [
    ...b.back,
    ...hole(oval(0, 0, 21)),
    ...oval(0, 0, 10),
    ...times(10, (i) => {
      const [x, y] = spin(i * 36, 15.5);
      return oval(x, y, 1.7);
    }).flat(),
  ];
}
