// lines the way a hand draws them: everything is gone over twice, and neither pass is quite
// straight. the same seed gives the same drawing, on the server and in the browser
export type Pen = (amount: number) => number;
export function pen(seed: number): Pen {
  let a = seed * 2654435769;
  return (amount) => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((((t ^ (t >>> 14)) >>> 0) / 2 ** 32) * 2 - 1) * amount;
  };
}
const n = (v: number) => Math.round(v * 10) / 10;

export type Box = { x: number; y: number; w: number; h: number };

// round the box without lifting the pen, a little past where it began
export function boxPath({ x, y, w, h }: Box, r: Pen) {
  const corners = [
    [x, y],
    [x + w, y],
    [x + w, y + h],
    [x, y + h],
    [x + 6, y],
  ] as const;
  let [px, py] = [x + r(1.4), y + r(1.4)];
  let d = `M${n(px)} ${n(py)}`;
  for (const [cx, cy] of corners.slice(1)) {
    const [tx, ty] = [cx + r(1.4), cy + r(1.4)];
    d += `Q${n((px + tx) / 2 + r(2.4))} ${n((py + ty) / 2 + r(2.4))} ${n(tx)} ${n(ty)}`;
    [px, py] = [tx, ty];
  }
  return d;
}

export function ovalPath({ x, y, w, h }: Box, r: Pen, turn = 1.06) {
  const steps = 10;
  const at = (i: number) => {
    const a = -Math.PI / 2 + (i / steps) * Math.PI * 2 * turn;
    return [x + w / 2 + (w / 2 + r(1.6)) * Math.cos(a), y + h / 2 + (h / 2 + r(1.6)) * Math.sin(a)];
  };
  const pts = Array.from({ length: steps + 1 }, (_, i) => at(i) as [number, number]);
  let d = `M${n(pts[0]![0])} ${n(pts[0]![1])}`;
  for (let i = 1; i < pts.length - 1; i++) {
    const [p, q] = [pts[i]!, pts[i + 1]!];
    d += `Q${n(p[0])} ${n(p[1])} ${n((p[0] + q[0]) / 2)} ${n((p[1] + q[1]) / 2)}`;
  }
  return d;
}

// a drum, for whatever keeps things
export function drumPath({ x, y, w, h }: Box, r: Pen) {
  const e = 9;
  const top = y + e + r(1);
  return `${ovalPath({ x, y, w, h: e * 2 }, r)}M${n(x + r(1))} ${n(top)}L${n(x + r(1.4))} ${n(y + h - e)}Q${n(x + w / 2)} ${n(y + h + e + r(2))} ${n(x + w + r(1.4))} ${n(y + h - e)}L${n(x + w + r(1))} ${n(top)}`;
}

// slanted strokes that fill a box
export function hatch({ x, y, w, h }: Box, r: Pen, gap = 7) {
  let d = "";
  for (let c = gap; c < w + h; c += gap) {
    const [ax, ay] = [Math.max(0, c - h), Math.min(c, h)];
    const [bx, by] = [Math.min(c, w), Math.max(0, c - w)];
    d += `M${n(x + ax + r(1))} ${n(y + ay + r(1))}L${n(x + bx + r(1))} ${n(y + by + r(1))}`;
  }
  return d;
}

export type Way = [x1: number, y1: number, cx: number, cy: number, x2: number, y2: number];
export function wayPath([x1, y1, cx, cy, x2, y2]: Way, r: Pen) {
  return `M${n(x1 + r(1))} ${n(y1 + r(1))}Q${n(cx + r(3))} ${n(cy + r(3))} ${x2} ${y2}`;
}
export function headPath([, , cx, cy, x2, y2]: Way, r: Pen) {
  const a = Math.atan2(y2 - cy, x2 - cx);
  const arm = (turn: number) =>
    `${n(x2 - 11 * Math.cos(a + turn) + r(0.8))} ${n(y2 - 11 * Math.sin(a + turn) + r(0.8))}`;
  return `M${arm(0.45)}L${x2} ${y2}L${arm(-0.45)}`;
}
