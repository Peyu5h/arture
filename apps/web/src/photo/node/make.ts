import { SHAPES } from "@arture/assets";
import { add, holds, type Spot } from "@arture/photo";
import { EllipseNode, type NodeOf, PathNode, RectNode, TextNode } from "@arture/schema";
import { FONTS } from "@arture/templates";
import type { TextPreset } from "@/editor/insert/text-presets";
import { fitText } from "@/editor/text/fit";
import { ensureFont } from "@/lib/font-catalogue";
import { drag } from "@/video/timeline/drag";
import { whole } from "../reading";
import type { Session } from "../session";
import type { Locate } from "../stage/move";
import type { NodeLayer } from "./edit";

const BASE = { id: "node", parentId: null, index: "a0", x: 0, y: 0 };

export const isNode = (l: { type: string } | undefined): l is NodeLayer => l?.type === "node";
export const isText = (
  l: { type: string } | undefined,
): l is NodeLayer & { node: NodeOf<"text"> } => isNode(l) && l.node.type === "text";

// words begin where the picture is pressed; pressing words that are there goes on with them
export async function type(s: Session, spot: Spot) {
  const { photo } = s;
  const there = photo.layers.findLast((l) => isText(l) && l.visible && holds(l, spot));
  if (there) {
    s.pick(there.id);
    return s.type(there.id);
  }
  // its letters have to be known to give it a box
  await ensureFont(FONTS.sans.family);
  const { w, h } = photo.size;
  const size = Math.max(12, Math.round(Math.min(w, h) / 12));
  const run = { text: "", font: FONTS.sans.family, weight: FONTS.sans.weight, size };
  const runs = [{ ...run, color: s.colors[0] }];
  const empty = TextNode.parse({
    ...BASE,
    type: "text",
    w: 1,
    h: size,
    runs,
    autoSize: "width",
  });
  const node = { ...empty, ...fitText(empty) };
  const box = { x: Math.round(spot.x), y: Math.round(spot.y - node.h / 2), w: node.w, h: node.h };
  const id = add(photo, { type: "node", name: "Text", node, size: [node.w, node.h], ...box });
  s.pick(id);
  s.type(id);
}

export function shapeNode(name: string, color: string): NodeLayer["node"] {
  const paint = { t: "solid", color };
  const plain = { ...BASE, w: 100, h: 100, fills: [paint] };
  if (name === "rectangle") return RectNode.parse({ ...plain, type: "rect" });
  if (name === "ellipse") return EllipseNode.parse({ ...plain, type: "ellipse" });
  const { d, evenodd, stroke } = SHAPES.find((x) => x.name === name)!;
  return PathNode.parse({
    ...plain,
    type: "path",
    d,
    viewBox: [100, 100],
    fillRule: evenodd ? "evenodd" : "nonzero",
    ...(stroke && { fills: [], strokes: [{ paint, width: 4, align: "center" }] }),
  });
}

const boxed = (x: number, y: number, w: number, h: number) => {
  const box = { x: Math.round(x), y: Math.round(y), w: Math.round(w), h: Math.round(h) };
  return { ...box, size: [box.w, box.h] as [number, number] };
};
const drawn = (s: Session, name: string, box: ReturnType<typeof boxed>) => {
  const { w, h } = box;
  const node = { ...shapeNode(name, s.colors[0]), w, h };
  const label = (name[0]!.toUpperCase() + name.slice(1)).replaceAll("-", " ");
  s.pick(add(s.photo, { type: "node", name: label, node, ...box }));
  s.use("move");
};

// in the middle of the picture, at a handy size
export function putShape(s: Session, name: string) {
  const { w, h } = s.photo.size;
  const side = Math.min(w, h) / 3;
  drawn(s, name, boxed((w - side) / 2, (h - side) / 2, side, side));
}
// dark words on a light picture, light ones on a dark one
export function inkFor(s: Session) {
  const px = whole(s, 24)?.data ?? [];
  let sum = 0;
  for (let i = 0; i < px.length; i += 4)
    sum += px[i]! * 0.2126 + px[i + 1]! * 0.7152 + px[i + 2]! * 0.0722;
  return sum / (px.length / 4) < 140 ? "#ffffff" : "#1c1c1c";
}
export async function putWords(s: Session, p: TextPreset) {
  await ensureFont(p.family);
  const { w, h } = s.photo.size;
  const k = Math.min(w, h) / 1080;
  const { text, family: font, weight, italic, spacing } = p;
  const size = Math.max(12, Math.round(p.size * k));
  const run = { text, font, weight, size, italic, spacing, color: inkFor(s) };
  const plain = TextNode.parse({
    ...BASE,
    type: "text",
    w: 1,
    h: size,
    runs: [run],
    align: "center",
    autoSize: "width",
  });
  const node = { ...plain, ...fitText(plain) };
  const box = boxed((w - node.w) / 2, (h - node.h) / 2, node.w, node.h);
  s.pick(add(s.photo, { type: "node", name: p.label, node, ...box }));
  s.use("move");
}

// a shape pulled from one corner to the other; a press alone makes one of a handy size
export function shape(s: Session, e: PointerEvent, at: Locate) {
  const a = at(e);
  const put = (x: number, y: number, w: number, h: number) => drawn(s, s.shape, boxed(x, y, w, h));
  let b = a;
  return drag(e, {
    move(ev) {
      b = at(ev);
      if (ev.shiftKey) {
        const far = Math.max(Math.abs(b.x - a.x), Math.abs(b.y - a.y));
        b = { x: a.x + Math.sign(b.x - a.x) * far, y: a.y + Math.sign(b.y - a.y) * far };
      }
      s.draw({ spots: [a, b], shape: "box", closed: true, wide: 0 });
    },
    end(ok) {
      s.draw(null);
      const [w, h] = [Math.abs(b.x - a.x), Math.abs(b.y - a.y)];
      if (ok && w > 1 && h > 1) put(Math.min(a.x, b.x), Math.min(a.y, b.y), w, h);
    },
    click() {
      const side = Math.min(s.photo.size.w, s.photo.size.h) / 4;
      put(a.x - side / 2, a.y - side / 2, side, side);
    },
  });
}
