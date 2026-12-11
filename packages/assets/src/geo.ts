// path builders for the shape library, all in a 100 by 100 box
export const f = (v: number) => Math.round(v * 100) / 100;
const pt = (r: number, a: number, cx = 50, cy = 50) =>
  `${f(cx + r * Math.cos(a))} ${f(cy + r * Math.sin(a))}`;
const poly = (pts: string[]) => `M${pts.join("L")}Z`;

export function polygon(sides: number, rot = -Math.PI / 2) {
  return poly(Array.from({ length: sides }, (_, i) => pt(50, rot + (i * 2 * Math.PI) / sides)));
}

export function star(points: number, inner: number, r = 50, cx = 50, cy = 50) {
  return poly(
    Array.from({ length: points * 2 }, (_, i) =>
      pt(i % 2 ? inner : r, -Math.PI / 2 + (i * Math.PI) / points, cx, cy),
    ),
  );
}

export function circle(cx: number, cy: number, r: number) {
  return `M${f(cx - r)} ${f(cy)}a${f(r)} ${f(r)} 0 1 0 ${f(2 * r)} 0a${f(r)} ${f(r)} 0 1 0 ${f(-2 * r)} 0Z`;
}

export function rrect(x: number, y: number, w: number, h: number, r: number) {
  return `M${x + r} ${y}H${x + w - r}A${r} ${r} 0 0 1 ${x + w} ${y + r}V${y + h - r}A${r} ${r} 0 0 1 ${x + w - r} ${y + h}H${x + r}A${r} ${r} 0 0 1 ${x} ${y + h - r}V${y + r}A${r} ${r} 0 0 1 ${x + r} ${y}Z`;
}

// a circle with rounded bumps, the classic badge edge
export function scallop(bumps: number, depth: number, r = 50, cx = 50, cy = 50) {
  const p: string[] = [];
  for (let i = 0; i < bumps * 8; i++) {
    const a = (i / (bumps * 8)) * 2 * Math.PI;
    p.push(pt(r - depth + depth * Math.cos(a * bumps), a, cx, cy));
  }
  return poly(p);
}

export function petals(count: number, r = 50) {
  const p: string[] = [];
  for (let i = 0; i < 360; i++) {
    const a = (i / 360) * 2 * Math.PI;
    p.push(pt(r * Math.abs(Math.cos((a * count) / 2)) ** 0.6, a));
  }
  return poly(p);
}

export function wave(cycles: number) {
  let d = "M0 50";
  const step = 100 / (cycles * 2);
  for (let i = 0; i < cycles * 2; i++) d += `q${f(step / 2)} ${i % 2 ? 30 : -30} ${f(step)} 0`;
  return d;
}

export function zigzag(teeth: number) {
  const step = 100 / teeth;
  let d = "M0 65";
  for (let i = 0; i < teeth; i++) d += `L${f(step * i + step / 2)} 35L${f(step * (i + 1))} 65`;
  return d;
}

// postage stamp: every edge bitten by half circles
export function stamp(n: number) {
  const s = 100 / n;
  const r = s / 4;
  const edge = (dx: number, dy: number) =>
    Array.from({ length: n }, () => {
      const a = `l${f((dx * (s - 2 * r)) / 2)} ${f((dy * (s - 2 * r)) / 2)}`;
      return `${a}a${f(r)} ${f(r)} 0 0 0 ${f(dx * 2 * r)} ${f(dy * 2 * r)}${a}`;
    }).join("");
  return `M0 0${edge(1, 0)}${edge(0, 1)}${edge(-1, 0)}${edge(0, -1)}Z`;
}

export function grid(cols: number, rows: number, cell: (c: number, r: number) => string) {
  let d = "";
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) d += cell(c, r);
  return d;
}

// convex polygon clipped to the 100 box (sutherland hodgman), for patterns
export function clip(pts: [number, number][]) {
  const sides: [(p: number[]) => number, number, number][] = [
    [(p) => p[0]!, 0, 1],
    [(p) => p[0]!, 100, -1],
    [(p) => p[1]!, 0, 1],
    [(p) => p[1]!, 100, -1],
  ];
  let out = pts;
  for (const [get, edge, sign] of sides) {
    const inp = out;
    out = [];
    inp.forEach((cur, i) => {
      const prev = inp[(i + inp.length - 1) % inp.length]!;
      const inC = sign * (get(cur) - edge) >= 0;
      const inP = sign * (get(prev) - edge) >= 0;
      if (inC !== inP) {
        const t = (edge - get(prev)) / (get(cur) - get(prev));
        out.push([prev[0] + t * (cur[0] - prev[0]), prev[1] + t * (cur[1] - prev[1])]);
      }
      if (inC) out.push(cur);
    });
  }
  return out.length ? poly(out.map(([x, y]) => `${f(x)} ${f(y)}`)) : "";
}
