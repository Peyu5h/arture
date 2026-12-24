export type Seg = { c: "M" | "L" | "C" | "Z"; p: number[] };

const ARGS: Record<string, number> = { M: 2, L: 2, H: 1, V: 1, C: 6, S: 4, Q: 4, T: 2, A: 7, Z: 0 };
const NUMBER = /[\s,]*([-+]?(?:\d+\.?\d*|\.\d+)(?:e[-+]?\d+)?)/iy;
// the two flags of an arc may be written with nothing between them
const FLAG = /[\s,]*([01])/y;

function numbers(s: string, arc: boolean) {
  const out: number[] = [];
  for (let at = 0; ; ) {
    const re = arc && [3, 4].includes(out.length % 7) ? FLAG : NUMBER;
    re.lastIndex = at;
    const m = re.exec(s);
    if (!m) return out;
    out.push(Number(m[1]));
    at = re.lastIndex;
  }
}

// svg path data as absolute moves, lines, cubics and closes, which is all a freeform shape knows
export function pathSegs(d: string): Seg[] {
  const out: Seg[] = [];
  let [x, y, startX, startY] = [0, 0, 0, 0];
  // the handle a smooth curve mirrors
  let [hx, hy] = [0, 0];
  let before = "";
  const add = (c: Seg["c"], ...p: number[]) => {
    if (c !== "M" && out[out.length - 1]?.c === "Z") out.push({ c: "M", p: [startX, startY] });
    out.push({ c, p });
  };
  const cubic = (...p: [number, number, number, number, number, number]) => {
    add("C", ...p);
    [, , hx, hy, x, y] = p;
  };
  const quad = (qx: number, qy: number, ex: number, ey: number) => {
    const near = (a: number, q: number) => a + (2 / 3) * (q - a);
    cubic(near(x, qx), near(y, qy), near(ex, qx), near(ey, qy), ex, ey);
    [hx, hy] = [qx, qy];
  };
  for (const [, letter = "", rest = ""] of d.matchAll(/([MLHVCSQTAZ])([^MLHVCSQTAZ]*)/gi)) {
    const C = letter.toUpperCase();
    if (C === "Z") {
      if (out.length && out[out.length - 1]!.c !== "Z") out.push({ c: "Z", p: [] });
      [x, y] = [startX, startY];
      before = "Z";
      continue;
    }
    const n = ARGS[C]!;
    const all = numbers(rest, C === "A");
    for (let i = 0; i + n <= all.length; i += n) {
      const v = all.slice(i, i + n);
      const down = (j: number) => C === "V" || (C === "A" ? j === 6 : C !== "H" && j % 2 === 1);
      if (letter !== C) for (let j = C === "A" ? 5 : 0; j < n; j++) v[j]! += down(j) ? y : x;
      const [a = 0, b = 0, c = 0, e = 0, f = 0, g = 0, h = 0] = v;
      const smooth = (kin: string) =>
        kin.includes(before) ? ([2 * x - hx, 2 * y - hy] as const) : ([x, y] as const);
      if (C === "M" && !i) {
        [x, y, startX, startY] = [a, b, a, b];
        add("M", x, y);
      } else if (C === "C") cubic(a, b, c, e, f, g);
      else if (C === "S") cubic(...smooth("CS"), a, b, c, e);
      else if (C === "Q") quad(a, b, c, e);
      else if (C === "T") quad(...smooth("QT"), a, b);
      else if (C === "A") for (const p of arc(x, y, a, b, c, !!e, !!f, g, h)) cubic(...p);
      else {
        [x, y] = [C === "V" ? x : a, C === "V" ? a : C === "H" ? y : b];
        add("L", x, y);
      }
      before = C;
    }
  }
  return out;
}

// every move starts a new one
export function pieces(segs: Seg[]) {
  const out: Seg[][] = [];
  for (const s of segs) {
    if (s.c === "M" || !out.length) out.push([]);
    out[out.length - 1]!.push(s);
  }
  return out;
}

type Six = [number, number, number, number, number, number];

// svg's own steps from end points to a centre, then one cubic for each quarter turn
function arc(
  x1: number,
  y1: number,
  rx0: number,
  ry0: number,
  turn: number,
  large: boolean,
  sweep: boolean,
  x2: number,
  y2: number,
): Six[] {
  if (x1 === x2 && y1 === y2) return [];
  let [rx, ry] = [Math.abs(rx0), Math.abs(ry0)];
  if (!rx || !ry) return [[x1, y1, x2, y2, x2, y2]];
  const [cos, sin] = [Math.cos((turn * Math.PI) / 180), Math.sin((turn * Math.PI) / 180)];
  const [dx, dy] = [(x1 - x2) / 2, (y1 - y2) / 2];
  const [px, py] = [cos * dx + sin * dy, cos * dy - sin * dx];
  const grow = Math.sqrt((px / rx) ** 2 + (py / ry) ** 2);
  if (grow > 1) [rx, ry] = [rx * grow, ry * grow];
  const off = (rx * py) ** 2 + (ry * px) ** 2;
  const k = Math.sqrt(Math.max(0, (rx * ry) ** 2 / off - 1)) * (large === sweep ? -1 : 1);
  const [qx, qy] = [(k * rx * py) / ry, (-k * ry * px) / rx];
  const cx = cos * qx - sin * qy + (x1 + x2) / 2;
  const cy = sin * qx + cos * qy + (y1 + y2) / 2;
  const from = Math.atan2((py - qy) / ry, (px - qx) / rx);
  let span = Math.atan2((-py - qy) / ry, (-px - qx) / rx) - from;
  if (sweep && span < 0) span += 2 * Math.PI;
  if (!sweep && span > 0) span -= 2 * Math.PI;
  const steps = Math.ceil(Math.abs(span) / (Math.PI / 2) - 1e-9);
  const step = span / steps;
  const t = (4 / 3) * Math.tan(step / 4);
  const at = (u: number, v: number): [number, number] => [
    cx + rx * u * cos - ry * v * sin,
    cy + rx * u * sin + ry * v * cos,
  ];
  return Array.from({ length: steps }, (_, i) => {
    const [a, b] = [from + i * step, from + (i + 1) * step];
    const p = at(Math.cos(a) - t * Math.sin(a), Math.sin(a) + t * Math.cos(a));
    const q = at(Math.cos(b) + t * Math.sin(b), Math.sin(b) - t * Math.cos(b));
    return [...p, ...q, ...at(Math.cos(b), Math.sin(b))];
  });
}
