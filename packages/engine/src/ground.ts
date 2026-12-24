import { isCutout, mirrored, type Node, type NodeOf } from "@arture/schema";
import type { DocStore } from "./doc-store";
import { gradientLine } from "./render/paint";

export type Ctx = CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D;
export type Box = { x: number; y: number; w: number; h: number };

export const hex = (c: string) => c.slice(0, 7).toLowerCase();
const inside = (b: Box, x: number, y: number) =>
  x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h;
export const overlap = (a: Box, b: Box) =>
  Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x)) *
  Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y));

export function mix(fg: string, bg: string, a: number) {
  const ch = (s: string, i: number) => Number.parseInt(s.slice(i, i + 2), 16);
  return `#${[1, 3, 5]
    .map((i) => Math.round(ch(fg, i) * a + ch(bg, i) * (1 - a)))
    .map((v) => v.toString(16).padStart(2, "0"))
    .join("")}`;
}
const average = (cs: string[]) => cs.reduce((a, c, i) => mix(c, a, 1 / (i + 1)));

// what a page is painted in at a point of it; without one, its one colour: a gradient's average
export function pageColour(
  { background: bg, w, h }: NodeOf<"page">,
  at?: { x: number; y: number },
) {
  if (typeof bg === "string") return bg;
  const stops = bg.stops.map(({ o, c }) => ({ o, c: hex(c) })).sort((a, b) => a.o - b.o);
  if (!at) return average(stops.map((s) => s.c));
  const l = gradientLine(bg, w, h);
  const [dx, dy] = [l.x2 - l.x1, l.y2 - l.y1];
  const along =
    bg.t === "linear"
      ? ((at.x - l.x1) * dx + (at.y - l.y1) * dy) / (dx * dx + dy * dy)
      : Math.hypot(at.x - w / 2, at.y - h / 2) / (Math.max(w, h) / 2);
  const next = stops.findIndex((s) => s.o >= along);
  const [a, b] = [stops[next - 1], stops[next]];
  if (!a || !b) return (b ?? stops.at(-1)!).c;
  return mix(b.c, a.c, (along - a.o) / (b.o - a.o));
}

// a page point in the layer's own straightened frame, since layers turn about their centre
export function local(b: Box, degrees: number, x: number, y: number) {
  if (!degrees) return { x, y };
  const r = (-degrees * Math.PI) / 180;
  const [cx, cy] = [b.x + b.w / 2, b.y + b.h / 2];
  const [dx, dy] = [x - cx, y - cy];
  return {
    x: cx + dx * Math.cos(r) - dy * Math.sin(r),
    y: cy + dx * Math.sin(r) + dy * Math.cos(r),
  };
}

// the colours a shape is painted in; none when it is empty or lets what is under it through
function paints(n: Node) {
  if (n.type !== "rect" && n.type !== "frame" && n.type !== "ellipse" && n.type !== "path")
    return [];
  const fill = n.fills[0];
  const colours =
    fill?.t === "solid"
      ? [fill.color]
      : fill?.t === "linear" || fill?.t === "radial"
        ? fill.stops.map((s) => s.c)
        : [];
  return colours.some((c) => c.length > 7) ? [] : colours.map(hex);
}
// a frame holds its text rather than hiding it, and a cut-out lets what is behind it through
export const opaque = (n: Node) =>
  n.type === "image" ? !isCutout(n) : n.type !== "frame" && paints(n).length > 0;

// whether a page point is on the shape itself; undefined on the ragged part of a path when there
// is no canvas to ask
function touches(n: Node, b: Box, px: number, py: number, ctx?: Ctx) {
  const { x, y } = local(b, n.rotation, px, py);
  if (!inside(b, x, y)) return false;
  const [fx, fy] = mirrored(n);
  const [u, v] = [0.5 + ((x - b.x) / b.w - 0.5) * fx, 0.5 + ((y - b.y) / b.h - 0.5) * fy];
  if (n.type === "ellipse") return (2 * u - 1) ** 2 + (2 * v - 1) ** 2 <= 1;
  if (n.type !== "path") return true;
  if (ctx && typeof Path2D !== "undefined") {
    const [w, h] = n.viewBox ?? [n.w, n.h];
    return ctx.isPointInPath(new Path2D(n.d), u * w, v * h, n.fillRule);
  }
  // any shape is likely filled near its middle
  return Math.max(Math.abs(u - 0.5), Math.abs(v - 0.5)) <= 0.3 || undefined;
}

// how much of a box a shape drawn over it hides, 0 to 1
export function covers(n: Node, shape: Box, box: Box, ctx?: Ctx) {
  if (n.type === "rect" && !n.rotation) return overlap(shape, box) / (box.w * box.h || 1);
  const at = [0.05, 0.2, 0.35, 0.5, 0.65, 0.8, 0.95];
  const hit = at.flatMap((u) =>
    [0.2, 0.5, 0.8].filter((v) => touches(n, shape, box.x + box.w * u, box.y + box.h * v, ctx)),
  );
  return hit.length / (at.length * 3);
}

// the colour drawn under a point: the topmost filled shape before the text, else the page.
// null when a photo is there, or a path nobody can measure, since only looking can tell
export function behind(
  store: DocStore,
  order: string[],
  upTo: number,
  x: number,
  y: number,
  page: string,
  ctx?: Ctx,
): string | null {
  for (let i = upTo - 1; i >= 0; i--) {
    const n = store.get(order[i]!)!;
    if (!n.visible) continue;
    const at = store.absolute(n.id);
    const hit = touches(n, { x: at.x, y: at.y, w: n.w, h: n.h }, x, y, ctx);
    if (hit === false) continue;
    if (n.type === "image") {
      if (n.opacity > 0.2) return null;
      continue;
    }
    if (n.opacity < 0.9 || n.blend) continue;
    const colours = paints(n);
    if (!colours.length) continue;
    return hit ? average(colours) : null;
  }
  return hex(page);
}
