import { corners, type Point, type Reach } from "@arture/pdf";
import type { Ink, InkTool } from "../tools";

const r = (v: number) => Math.round(v * 100) / 100;
const solid = (color: string) => ({ t: "solid", color });

export function boxOf(points: readonly Point[]) {
  const [xs, ys] = [points.map((p) => p.x), points.map((p) => p.y)];
  const [x, y] = [Math.min(...xs), Math.min(...ys)];
  return { x, y, w: Math.max(...xs) - x, h: Math.max(...ys) - y };
}

// a create op for an outline given in page points. it can be scaled later, so it knows the box it
// was drawn in; a flat one still needs some height to be scaled from
function outline(
  page: string,
  name: string,
  points: readonly Point[],
  d: (at: (p: Point) => string) => string,
  props: Record<string, unknown>,
) {
  const { x, y, w, h } = boxOf(points);
  const size = { w: Math.max(1, r(w)), h: Math.max(1, r(h)) };
  return {
    op: "create",
    id: "tmp_new",
    type: "path",
    parentId: page,
    props: {
      name,
      x: r(x),
      y: r(y),
      ...size,
      viewBox: [size.w, size.h],
      d: d((p) => `${r(p.x - x)} ${r(p.y - y)}`),
      ...props,
    },
  };
}

const stroke = ({ color, width }: Ink) => ({
  fills: [],
  strokes: [{ paint: solid(color), width, align: "center" }],
});

// through the middle between each two points, bent by the point itself, so a hand looks steady
export function smooth(points: readonly Point[], at: (p: Point) => string) {
  const [first, ...rest] = points;
  if (!first) return "";
  const last = rest.at(-1);
  if (!last) return `M${at(first)}L${at({ x: first.x + 0.01, y: first.y })}`;
  const bends = rest.slice(0, -1).map((p, i) => {
    const next = rest[i + 1]!;
    return `Q${at(p)} ${at({ x: (p.x + next.x) / 2, y: (p.y + next.y) / 2 })}`;
  });
  return `M${at(first)}${bends.join("")}L${at(last)}`;
}

// a highlight has the height of its words, and this one where it is drawn by hand
const HAND = 12;
export const handInk = (ink: Ink): Ink => ({ ...ink, width: ink.width || HAND });

export const inkOp = (
  page: string,
  tool: "pen" | "highlight",
  points: readonly Point[],
  ink: Ink,
) =>
  outline(page, tool === "pen" ? "Drawing" : "Highlight", points, (at) => smooth(points, at), {
    ...stroke(handInk(ink)),
    ...(tool === "highlight" && { blend: "multiply" }),
  });

// where a line ends when it is held to eighths of a turn
export function held(from: Point, to: Point): Point {
  const step = Math.PI / 4;
  const angle = Math.round(Math.atan2(to.y - from.y, to.x - from.x) / step) * step;
  const length = Math.hypot(to.x - from.x, to.y - from.y);
  return { x: from.x + length * Math.cos(angle), y: from.y + length * Math.sin(angle) };
}

export function arrowHead(from: Point, to: Point, width: number): [Point, Point] {
  const back = Math.atan2(from.y - to.y, from.x - to.x);
  const length = 5 + width * 3;
  const side = (turn: number) => ({
    x: to.x + length * Math.cos(back + turn),
    y: to.y + length * Math.sin(back + turn),
  });
  return [side(0.45), side(-0.45)];
}

export function lineOp(page: string, tool: "line" | "arrow", from: Point, to: Point, ink: Ink) {
  const head = tool === "arrow" ? arrowHead(from, to, ink.width) : [];
  const [a, b] = head;
  return outline(
    page,
    tool === "line" ? "Line" : "Arrow",
    [from, to, ...head],
    (at) => `M${at(from)}L${at(to)}${a && b ? `M${at(a)}L${at(to)}L${at(b)}` : ""}`,
    stroke(ink),
  );
}

const NAMES = { highlight: "Highlight", underline: "Underline", strike: "Strikethrough" };
export type WordTool = keyof typeof NAMES & InkTool;

// one layer over all the words that were chosen, however many lines they take
export function markOp(page: string, tool: WordTool, reach: readonly Reach[], ink: Ink) {
  const strip = (r: Reach): [number, number] => {
    const half = Math.max(0.35, r.line.size * 0.03) * ink.width;
    if (tool === "underline") return [-0.1, 0.1 + (2 * half) / r.line.size];
    if (tool === "strike") return [0.28 + half / r.line.size, -0.28 + half / r.line.size];
    return [0.85, 0.25];
  };
  const quads = reach.map((part) => corners(part, ...strip(part)));
  return outline(
    page,
    NAMES[tool],
    quads.flat(),
    (at) => quads.map((q) => `M${q.map(at).join("L")}Z`).join(""),
    {
      fills: [solid(ink.color)],
      strokes: [],
      ...(tool === "highlight" && { blend: "multiply" }),
    },
  );
}

export function hideOp(page: string, a: Point, b: Point) {
  const { x, y, w, h } = boxOf([a, b]);
  return {
    op: "create",
    id: "tmp_new",
    type: "rect",
    parentId: page,
    props: {
      name: "Hidden for good",
      role: HIDE,
      x: r(x),
      y: r(y),
      w: r(w),
      h: r(h),
      fills: [solid("#000000")],
      strokes: [],
    },
  };
}
// the role of a box that hides what is under it for good
export const HIDE = "hide";
