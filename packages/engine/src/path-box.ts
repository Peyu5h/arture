type Point = [number, number];
type Segment = { c: string; v: number[] };

const PART = /([a-zA-Z])|(-?(?:\d+\.?\d*|\.\d+)(?:e[-+]?\d+)?)/g;
// numbers per segment
const ARGS: Record<string, number> = { M: 2, L: 2, T: 2, H: 1, V: 1, S: 4, Q: 4, C: 6, A: 7, Z: 0 };
const STEPS = 16;
const along = Array.from({ length: STEPS }, (_, i) => (i + 1) / STEPS);

function parse(d: string) {
  const out: Segment[] = [];
  let c = "";
  let v: number[] = [];
  for (const [, letter, number] of d.matchAll(PART)) {
    if (letter) {
      if (v.length || !(letter.toUpperCase() in ARGS)) return null;
      c = letter;
      if (c.toUpperCase() === "Z") out.push({ c, v: [] });
      continue;
    }
    if (!c || c.toUpperCase() === "Z") return null;
    v.push(Number(number));
    if (v.length < ARGS[c.toUpperCase()]!) continue;
    out.push({ c, v });
    v = [];
    // more numbers after a move are lines
    if (c === "M") c = "L";
    if (c === "m") c = "l";
  }
  // the first move is absolute whatever its case
  if (out[0]) out[0].c = out[0].c.toUpperCase();
  return out.length && !v.length ? out : null;
}

const curve = (p: Point[], t: number): Point => {
  let q = p;
  while (q.length > 1)
    q = q.slice(1).map((b, i): Point => {
      const a = q[i]!;
      return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
    });
  return q[0]!;
};

// svg 2, b.2.4: from the ends of an arc to its centre and angles
function arc([x1, y1]: Point, v: number[], [x2, y2]: Point): Point[] {
  let [rx, ry] = [Math.abs(v[0]!), Math.abs(v[1]!)];
  if (!rx || !ry) return [[x2, y2]];
  const turn = (v[2]! * Math.PI) / 180;
  const [cos, sin] = [Math.cos(turn), Math.sin(turn)];
  const [dx, dy] = [(x1 - x2) / 2, (y1 - y2) / 2];
  const [px, py] = [cos * dx + sin * dy, cos * dy - sin * dx];
  const grow = Math.sqrt(Math.max(1, (px / rx) ** 2 + (py / ry) ** 2));
  [rx, ry] = [rx * grow, ry * grow];
  const off = (rx * py) ** 2 + (ry * px) ** 2;
  const k = Math.sqrt(Math.max(0, ((rx * ry) ** 2 - off) / (off || 1))) * (v[3] === v[4] ? -1 : 1);
  const [qx, qy] = [(k * rx * py) / ry, (-k * ry * px) / rx];
  const start = Math.atan2((py - qy) / ry, (px - qx) / rx);
  let sweep = Math.atan2((-py - qy) / ry, (-px - qx) / rx) - start;
  if (v[4] && sweep < 0) sweep += 2 * Math.PI;
  if (!v[4] && sweep > 0) sweep -= 2 * Math.PI;
  return along.map((t) => {
    const [ex, ey] = [rx * Math.cos(start + sweep * t) + qx, ry * Math.sin(start + sweep * t) + qy];
    return [cos * ex - sin * ey + (x1 + x2) / 2, sin * ex + cos * ey + (y1 + y2) / 2];
  });
}

// points along the whole outline, close enough to measure it by
function walk(segments: Segment[]) {
  const out: Point[] = [];
  let at: Point = [0, 0];
  let first: Point = [0, 0];
  // the last control point, which a smooth curve mirrors
  let last: Point = [0, 0];
  let before = "";
  for (const { c, v } of segments) {
    const kind = c.toUpperCase();
    const [ox, oy] = c === kind ? [0, 0] : at;
    const p: Point[] = [];
    for (let i = kind === "A" ? 5 : 0; i + 1 < v.length; i += 2)
      p.push([ox + v[i]!, oy + v[i + 1]!]);
    const mirror = (after: string): Point =>
      after.includes(before) && before ? [2 * at[0] - last[0], 2 * at[1] - last[1]] : at;
    if (kind === "S") p.unshift(mirror("CS"));
    if (kind === "T") p.unshift(mirror("QT"));
    const end: Point =
      kind === "Z"
        ? first
        : kind === "H"
          ? [ox + v[0]!, at[1]]
          : kind === "V"
            ? [at[0], oy + v[0]!]
            : p.at(-1)!;
    if (kind === "A") out.push(...arc(at, v, end));
    else if (p.length > 1) out.push(...along.map((t) => curve([at, ...p], t)));
    out.push(end);
    last = p.at(-2) ?? end;
    if (kind === "M") first = end;
    at = end;
    before = kind;
  }
  return out;
}

const round = (n: number) => Math.round(n * 100) / 100;

// a drawing moved to start at 0,0 and the box it fills, so a layer is as big as what is drawn
export function trimPath(d: string) {
  const segments = parse(d);
  if (!segments) return null;
  const points = walk(segments);
  const [xs, ys] = [points.map((p) => p[0]), points.map((p) => p[1])];
  const [left, top] = [Math.min(...xs), Math.min(...ys)];
  const moved = segments.map(({ c, v }) => {
    if (c !== c.toUpperCase()) return c + v.join(" ");
    const shift = (n: number, i: number) => {
      if (c === "H") return n - left;
      if (c === "V") return n - top;
      if (c === "A") return i < 5 ? n : n - (i === 5 ? left : top);
      return n - (i % 2 ? top : left);
    };
    return c + v.map((n, i) => round(shift(n, i))).join(" ");
  });
  return {
    d: moved.join(""),
    x: round(left),
    y: round(top),
    w: round(Math.max(...xs) - left),
    h: round(Math.max(...ys) - top),
  };
}
