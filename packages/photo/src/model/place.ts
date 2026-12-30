import type { Place, Size } from "./schema";

// a 2d matrix the way canvas writes it: x' = a x + c y + e, y' = b x + d y + f
export type Matrix = readonly [a: number, b: number, c: number, d: number, e: number, f: number];
export type Spot = { x: number; y: number };

export const times = (m: Matrix, n: Matrix): Matrix => [
  m[0] * n[0] + m[2] * n[1],
  m[1] * n[0] + m[3] * n[1],
  m[0] * n[2] + m[2] * n[3],
  m[1] * n[2] + m[3] * n[3],
  m[0] * n[4] + m[2] * n[5] + m[4],
  m[1] * n[4] + m[3] * n[5] + m[5],
];
export function inverse([a, b, c, d, e, f]: Matrix): Matrix {
  const k = a * d - b * c || 1e-12;
  return [d / k, -b / k, -c / k, a / k, (c * f - d * e) / k, (b * e - a * f) / k];
}
export const apply = (m: Matrix, { x, y }: Spot): Spot => ({
  x: m[0] * x + m[2] * y + m[4],
  y: m[1] * x + m[3] * y + m[5],
});

// from the px of a layer to the px of the picture
export function matrixOf(p: Place, [sw, sh]: readonly [number, number]): Matrix {
  const [kx, ky] = [p.flip?.includes("x") ? -1 : 1, p.flip?.includes("y") ? -1 : 1];
  const t = (p.rotation * Math.PI) / 180;
  const [cos, sin] = [Math.cos(t), Math.sin(t)];
  const [a, b, c, d] = [
    (cos * kx * p.w) / sw,
    (sin * kx * p.w) / sw,
    (-sin * ky * p.h) / sh,
    (cos * ky * p.h) / sh,
  ];
  const [mx, my] = [p.x + p.w / 2, p.y + p.h / 2];
  return [a, b, c, d, mx - (a * sw + c * sh) / 2, my - (b * sw + d * sh) / 2];
}

// the four corners as they stand, clockwise from the top left
export function cornersOf(p: Place): [Spot, Spot, Spot, Spot] {
  const m = matrixOf({ ...p, flip: undefined }, [1, 1]);
  return [
    { x: 0, y: 0 },
    { x: 1, y: 0 },
    { x: 1, y: 1 },
    { x: 0, y: 1 },
  ].map((s) => apply(m, s)) as [Spot, Spot, Spot, Spot];
}
export type Box = { x: number; y: number; w: number; h: number };
export function boundsOf(spots: Spot[]): Box {
  const [xs, ys] = [spots.map((s) => s.x), spots.map((s) => s.y)];
  const [x, y] = [Math.min(...xs), Math.min(...ys)];
  return { x, y, w: Math.max(...xs) - x, h: Math.max(...ys) - y };
}

const turnOf = (deg: number) => ((((deg + 180) % 360) + 360) % 360) - 180;
const about = (p: Place, middle: Spot): Place => ({
  ...p,
  x: middle.x - p.w / 2,
  y: middle.y - p.h / 2,
});
const middle = (p: Place): Spot => ({ x: p.x + p.w / 2, y: p.y + p.h / 2 });

// one side or corner is pulled to a point of the picture, -1 to 1 each way; what lies across from
// it stays, or the middle does
export function pulled(
  p: Place,
  [u, v]: readonly [number, number],
  to: Spot,
  { even = false, middle: still = false } = {},
): Place {
  const t = (p.rotation * Math.PI) / 180;
  const [cos, sin] = [Math.cos(t), Math.sin(t)];
  const m = middle(p);
  // counted along the sides of the box, from its middle
  const dx = (to.x - m.x) * cos + (to.y - m.y) * sin;
  const dy = (to.y - m.y) * cos - (to.x - m.x) * sin;
  const far = still ? 0 : 0.5;
  const k = still ? 2 : 1;
  let w = u ? Math.max(1, (u * dx + p.w * far) * k) : p.w;
  let h = v ? Math.max(1, (v * dy + p.h * far) * k) : p.h;
  if (even) {
    // the side that was pulled further leads
    const by = !v || (u && w / p.w > h / p.h) ? w / p.w : h / p.h;
    [w, h] = [p.w * by, p.h * by];
  }
  const [ox, oy] = still ? [0, 0] : [(u * (w - p.w)) / 2, (v * (h - p.h)) / 2];
  return about({ ...p, w, h }, { x: m.x + ox * cos - oy * sin, y: m.y + ox * sin + oy * cos });
}
export const spun = (p: Place, deg: number): Place => ({ ...p, rotation: turnOf(deg) });

// whether a point of the picture lies on the box
export function holds(p: Place, spot: Spot) {
  const q = apply(inverse(matrixOf(p, [1, 1])), spot);
  return q.x >= 0 && q.y >= 0 && q.x <= 1 && q.y <= 1;
}

// the part of a picture that stays when it is cropped, and how far everything is turned about its
// middle first
export type Cut = { box: Box; turn: number };
const cornersIn = ({ box, turn }: Cut) => {
  const at = { x: box.x + box.w / 2, y: box.y + box.h / 2 };
  return cornersOf({ ...box, rotation: 0 }).map((s) => {
    const p = turned({ ...s, w: 1e-9, h: 1e-9, rotation: 0 }, -turn, at);
    return { x: p.x - at.x, y: p.y - at.y };
  });
};
// small enough that no empty corner is left, with the same middle and shape
export function filled(cut: Cut, size: Size): Cut {
  const { box } = cut;
  const at = { x: box.x + box.w / 2, y: box.y + box.h / 2 };
  let k = 1;
  for (const s of cornersIn(cut))
    for (const [d, room] of [
      [s.x, size.w - at.x],
      [-s.x, at.x],
      [s.y, size.h - at.y],
      [-s.y, at.y],
    ] as const)
      if (d > 1e-6) k = Math.min(k, Math.max(0, room) / d);
  const [w, h] = [box.w * k, box.h * k];
  return { ...cut, box: { x: at.x - w / 2, y: at.y - h / 2, w, h } };
}

// turned with everything else about a point
export function turned(p: Place, deg: number, at: Spot): Place {
  const t = (deg * Math.PI) / 180;
  const m = middle(p);
  const [dx, dy] = [m.x - at.x, m.y - at.y];
  const to = {
    x: at.x + dx * Math.cos(t) - dy * Math.sin(t),
    y: at.y + dx * Math.sin(t) + dy * Math.cos(t),
  };
  return about({ ...p, rotation: turnOf(p.rotation + deg) }, to);
}

// mirrored with everything else, about the middle of a picture
export function mirrored(p: Place, axis: "x" | "y", size: Size): Place {
  const m = middle(p);
  const to = axis === "x" ? { x: size.w - m.x, y: m.y } : { x: m.x, y: size.h - m.y };
  const on = new Set(p.flip ?? "");
  if (!on.delete(axis)) on.add(axis);
  const flip = `${on.has("x") ? "x" : ""}${on.has("y") ? "y" : ""}` as Place["flip"] | "";
  return about({ ...p, rotation: turnOf(-p.rotation), flip: flip || undefined }, to);
}

export const scaled = (p: Place, kx: number, ky: number): Place => {
  // a turned box can only grow evenly; the middle still goes where it should
  const even = p.rotation % 90 !== 0;
  const upright = p.rotation % 180 === 0;
  const k = Math.sqrt(kx * ky);
  const m = middle(p);
  const [w, h] = even ? [k, k] : upright ? [kx, ky] : [ky, kx];
  return about({ ...p, w: p.w * w, h: p.h * h }, { x: m.x * kx, y: m.y * ky });
};
