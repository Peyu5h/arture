// the pen the build draws our own pictures with: closed cubic outlines that can be moved, turned
// and mirrored, always wound the same way so overlapping parts join instead of cutting holes
export type Pt = readonly [x: number, y: number];
export type Cubic = readonly [Pt, Pt, Pt];
export type Outline = { at: Pt; to: Cubic[] };
export type Ink = Outline[];
type Turn = { x?: number; y?: number; turn?: number; size?: number; flip?: boolean };

const RAD = Math.PI / 180;

// whole units from point to point: a third of the size, and nothing is drawn under 1000 wide
export function path(ink: Ink) {
  let d = "";
  for (const { at, to } of ink) {
    let [x, y] = [Math.round(at[0]), Math.round(at[1])];
    d += `M${x} ${y}`;
    for (const c of to) {
      if (c[1] === c[2]) {
        const [dx, dy] = [Math.round(c[2][0]) - x, Math.round(c[2][1]) - y];
        if (dx || dy) d += `l${dx}${dy < 0 ? "" : " "}${dy}`;
        [x, y] = [x + dx, y + dy];
        continue;
      }
      const n = c.flatMap((p) => [Math.round(p[0]) - x, Math.round(p[1]) - y]);
      d += `c${n.map((v, i) => (i && v >= 0 ? ` ${v}` : v)).join("")}`;
      [x, y] = [x + n[4]!, y + n[5]!];
    }
    d += "Z";
  }
  return d;
}

export function put(ink: Ink, { x = 0, y = 0, turn = 0, size = 1, flip = false }: Turn): Ink {
  const [cos, sin] = [Math.cos(turn * RAD) * size, Math.sin(turn * RAD) * size];
  const go = ([px, py]: Pt): Pt => {
    const v = flip ? -py : py;
    return [x + px * cos - v * sin, y + px * sin + v * cos];
  };
  return ink.map(({ at, to }) => {
    const moved = {
      at: go(at),
      to: to.map(([a, b, c]): Cubic => {
        const end = go(c);
        return [go(a), b === c ? end : go(b), end];
      }),
    };
    return flip ? backwards(moved) : moved;
  });
}

const backwards = ({ at, to }: Outline): Outline => {
  const ends = [at, ...to.map((c) => c[2])];
  return {
    at: ends.at(-1)!,
    to: to
      .map((c, i): Cubic => (c[1] === c[2] ? [c[2], ends[i]!, ends[i]!] : [c[1], c[0], ends[i]!]))
      .reverse(),
  };
};

const line = (a: Pt, b: Pt): Cubic => [a, b, b];
export const poly = (...pts: Pt[]): Ink => [
  { at: pts[0]!, to: [...pts.slice(1), pts[0]!].map((p, i) => line(pts[i]!, p)) },
];
export const box = (x: number, y: number, w: number, h: number) =>
  poly([x, y], [x + w, y], [x + w, y + h], [x, y + h]);

const K = 0.5523;
export const oval = (x: number, y: number, rx: number, ry = rx): Ink => [
  {
    at: [x, y - ry],
    to: [
      [
        [x + rx * K, y - ry],
        [x + rx, y - ry * K],
        [x + rx, y],
      ],
      [
        [x + rx, y + ry * K],
        [x + rx * K, y + ry],
        [x, y + ry],
      ],
      [
        [x - rx * K, y + ry],
        [x - rx, y + ry * K],
        [x - rx, y],
      ],
      [
        [x - rx, y - ry * K],
        [x - rx * K, y - ry],
        [x, y - ry],
      ],
    ],
  },
];
// the same outline cut out of what is below it
export const hole = (ink: Ink): Ink => ink.map(backwards);
export const ring = (x: number, y: number, r: number, w: number) => [
  ...oval(x, y, r),
  ...hole(oval(x, y, r - w)),
];

// a smooth closed outline through points
export function round(pts: Pt[], tight = 6): Ink {
  const n = pts.length;
  const p = (i: number) => pts[(i + n) % n]!;
  return [
    {
      at: p(0),
      to: pts.map((_, i): Cubic => {
        const [a, b, c, d] = [p(i - 1), p(i), p(i + 1), p(i + 2)];
        return [
          [b[0] + (c[0] - a[0]) / tight, b[1] + (c[1] - a[1]) / tight],
          [c[0] - (d[0] - b[0]) / tight, c[1] - (d[1] - b[1]) / tight],
          c,
        ];
      }),
    },
  ];
}

// a pen line through points, its width given along the way from 0 to 1
export function stroke(pts: Pt[], width: number | ((t: number) => number)): Ink {
  const w = typeof width === "number" ? () => width : width;
  const n = pts.length;
  const side = (sign: number) =>
    pts.map(([x, y], i): Pt => {
      const [a, b] = [pts[Math.max(0, i - 1)]!, pts[Math.min(n - 1, i + 1)]!];
      const len = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
      const half = (sign * Math.max(0.4, w(i / (n - 1)))) / 2;
      return [x + ((b[1] - a[1]) / len) * half, y - ((b[0] - a[0]) / len) * half];
    });
  return round([...side(1), ...side(-1).reverse()], 6);
}

// points along a curve given by its two ends and a bend, with the direction there in degrees
export function bow(a: Pt, b: Pt, bend: number, n = 24) {
  const mid: Pt = [
    (a[0] + b[0]) / 2 + (b[1] - a[1]) * bend,
    (a[1] + b[1]) / 2 - (b[0] - a[0]) * bend,
  ];
  return Array.from({ length: n + 1 }, (_, i) => {
    const t = i / n;
    const u = 1 - t;
    const at = (k: 0 | 1) => u * u * a[k] + 2 * u * t * mid[k] + t * t * b[k];
    const to = (k: 0 | 1) => 2 * u * (mid[k] - a[k]) + 2 * t * (b[k] - mid[k]);
    return { p: [at(0), at(1)] as Pt, turn: Math.atan2(to(1), to(0)) / RAD, t };
  });
}

// the same picture on every machine
export function dice(seed: number) {
  let s = seed * 7919 + 13;
  const next = () => {
    s = (s * 16807) % 2147483647;
    return (s % 100000) / 100000;
  };
  return {
    next,
    from: (a: number, b: number) => a + next() * (b - a),
    of: <T>(list: readonly T[]) => list[Math.floor(next() * list.length)]!,
  };
}
export const times = <T>(n: number, make: (i: number) => T) =>
  Array.from({ length: n }, (_, i) => make(i));
export const spin = (deg: number, r: number, x = 0, y = 0): Pt => [
  x + r * Math.cos(deg * RAD),
  y + r * Math.sin(deg * RAD),
];

// only what lies on the page: a shape on the canvas is not cut off at its box
export function trim(ink: Ink, w: number, h: number): Ink {
  const sides: [axis: 0 | 1, edge: number, keep: 1 | -1][] = [
    [0, 0, 1],
    [0, w, -1],
    [1, 0, 1],
    [1, h, -1],
  ];
  return ink.flatMap((o) => {
    const ends = [o.at, ...o.to.flat()];
    if (ends.every(([x, y]) => x >= 0 && x <= w && y >= 0 && y <= h)) return [o];
    let pts: Pt[] = [o.at];
    for (const [a, b, c] of o.to) {
      const from = pts.at(-1)!;
      const steps =
        b === c ? 1 : Math.min(30, 4 + Math.ceil(Math.hypot(c[0] - from[0], c[1] - from[1]) / 25));
      for (let i = 1; i <= steps; i++) {
        const t = i / steps;
        const u = 1 - t;
        const at = (k: 0 | 1) =>
          u ** 3 * from[k] + 3 * u * u * t * a[k] + 3 * u * t * t * b[k] + t ** 3 * c[k];
        pts.push(steps === 1 ? c : [at(0), at(1)]);
      }
    }
    for (const [axis, edge, keep] of sides)
      pts = pts.flatMap((p, i): Pt[] => {
        const q = pts[(i + pts.length - 1) % pts.length]!;
        const [inP, inQ] = [keep * (p[axis] - edge) >= 0, keep * (q[axis] - edge) >= 0];
        const t = (edge - q[axis]) / (p[axis] - q[axis]);
        const cut: Pt = [q[0] + t * (p[0] - q[0]), q[1] + t * (p[1] - q[1])];
        return [...(inP === inQ ? [] : [cut]), ...(inP ? [p] : [])];
      });
    return pts.length > 2 ? poly(...pts) : [];
  });
}

// a box with round corners
export const soft = (x: number, y: number, w: number, h: number, r: number): Ink => {
  const k = r * 0.45;
  return [
    {
      at: [x + r, y],
      to: [
        [
          [x + r, y],
          [x + w - r, y],
          [x + w - r, y],
        ],
        [
          [x + w - k, y],
          [x + w, y + k],
          [x + w, y + r],
        ],
        [
          [x + w, y + r],
          [x + w, y + h - r],
          [x + w, y + h - r],
        ],
        [
          [x + w, y + h - k],
          [x + w - k, y + h],
          [x + w - r, y + h],
        ],
        [
          [x + w - r, y + h],
          [x + r, y + h],
          [x + r, y + h],
        ],
        [
          [x + k, y + h],
          [x, y + h - k],
          [x, y + h - r],
        ],
        [
          [x, y + h - r],
          [x, y + r],
          [x, y + r],
        ],
        [
          [x, y + k],
          [x + k, y],
          [x + r, y],
        ],
      ],
    },
  ];
};
