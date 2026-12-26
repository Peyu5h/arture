import { type Ink, type Outline, oval, type Pt, put, spin, times } from "@arture/assets/pen";

// one leaf shape from 0,0 up to 0,-len. tip 0 is round, 1 is drawn out to a fine point
export function petal(len: number, width: number, tip = 0.5, belly = 0.45): Ink {
  const w = width / 2;
  const y = -len * belly;
  const side = (s: 1 | -1) =>
    [
      [
        [s * w * 0.75, -len * belly * 0.12],
        [s * w, y + len * belly * 0.45],
        [s * w, y],
      ],
      [
        [s * w, y - (len + y) * 0.45],
        [s * w * 0.62 * (1 - tip), -len + (len + y) * (0.12 + tip * 0.3)],
        [0, -len],
      ],
    ] as Outline["to"];
  const [up, down] = [side(-1), side(1)];
  const back: Outline["to"] = [
    [down[1]![1], down[1]![0], down[0]![2]],
    [down[0]![1], down[0]![0], [0, 0]],
  ];
  return [{ at: [0, 0], to: [...up, ...back] }];
}

// the same piece all the way round a point, r out from it
export const wheel = (
  n: number,
  ink: Ink,
  { x, y, r = 0, from = 0, over = 360 }: Record<string, number> & { x: number; y: number },
): Ink =>
  times(n, (i) => {
    const turn = from! + (over! * i) / n;
    const [px, py] = spin(turn - 90, r!, x, y);
    return put(ink, { x: px, y: py, turn });
  }).flat();

export const beads = (n: number, r: number, size: number, x: number, y: number, from = 0) =>
  wheel(n, oval(0, 0, size), { x, y, r, from });

// a band of half circles round a point, for the edge of a disc
export const frill = (n: number, r: number, x: number, y: number, deep = 1): Ink => {
  const s = (Math.PI * r) / n;
  return [...oval(x, y, r), ...wheel(n, oval(0, 0, s * 1.04, s * deep), { x, y, r })];
};

// a mughal arch: three lobes up each side and a point in the middle
export function arch(
  left: number,
  right: number,
  spring: number,
  top: number,
  sill: number,
  peak = 52,
) {
  const mid = (left + right) / 2;
  const at = (i: number) => {
    const a = (i / 7) * Math.PI;
    return [mid - (mid - left) * Math.cos(a), spring - (spring - top) * Math.sin(a)] as const;
  };
  const lobe = (i: number) => {
    const [[ax, ay], [bx, by]] = [at(i - 1), at(i)];
    const r = Math.round(Math.hypot(bx - ax, by - ay) * 0.54);
    return `A${r} ${r} 0 0 1 ${bx.toFixed(1)} ${by.toFixed(1)}`;
  };
  const [[ax, ay], [bx, by]] = [at(3), at(4)];
  const high = top - peak;
  const [k, j] = [(mid - left) / 382, peak / 52];
  return [
    `M${left} ${sill}V${spring}`,
    ...[1, 2, 3].map(lobe),
    `C${ax + 14 * k} ${ay - 46 * j * k} ${mid - 26 * k} ${high + 34 * j} ${mid} ${high}`,
    `C${mid + 26 * k} ${high + 34 * j} ${bx - 14 * k} ${by - 46 * j * k} ${bx.toFixed(1)} ${by.toFixed(1)}`,
    ...[5, 6, 7].map(lobe),
    `V${sill}Z`,
  ].join("");
}

// a line round the page with its corners taken in
export const border = (w: number, h: number, m: number, c: number) =>
  `M${m + c} ${m}H${w - m - c}A${c} ${c} 0 0 0 ${w - m} ${m + c}V${h - m - c}A${c} ${c} 0 0 0 ${w - m - c} ${h - m}H${m + c}A${c} ${c} 0 0 0 ${m} ${h - m - c}V${m + c}A${c} ${c} 0 0 0 ${m + c} ${m}Z`;

// a string of flowers hung between two points, as the middles of its flowers
export function hang(a: Pt, b: Pt, drop: number, gap: number): Pt[] {
  const at = (t: number): Pt => [
    a[0] + (b[0] - a[0]) * t,
    a[1] + (b[1] - a[1]) * t + 4 * drop * t * (1 - t),
  ];
  const fine = times(401, (i) => at(i / 400));
  const out: Pt[] = [a];
  let run = 0;
  for (let i = 1; i < fine.length; i++) {
    const [p, q] = [fine[i - 1]!, fine[i]!];
    run += Math.hypot(q[0] - p[0], q[1] - p[1]);
    if (run >= gap * out.length) out.push(q);
  }
  return out;
}

// a marigold in three tones, darkest first
export function marigold(at: readonly Pt[], r: number): [Ink, Ink, Ink] {
  const ring = (n: number, k: number, out: number, size: number, from = 0) =>
    at.flatMap(([x, y], i) => [
      ...oval(x, y, out * r),
      ...wheel(n, oval(0, 0, size * r, size * r * k), { x, y, r: out * r, from: from + i * 17 }),
    ]);
  return [ring(13, 1, 0.8, 0.22), ring(11, 1.1, 0.54, 0.19, 9), ring(7, 1.2, 0.24, 0.16)];
}

// a gradient of old gold, for lines and small ornaments
export const GOLD = { colors: ["#a87422", "#f0d488", "#c08f35", "#8f5f17"], angle: 135 };
