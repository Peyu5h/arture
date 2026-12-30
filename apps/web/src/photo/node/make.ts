import { SHAPES } from "@arture/assets";
import { add, holds, type Spot } from "@arture/photo";
import { EllipseNode, type NodeOf, PathNode, RectNode, TextNode } from "@arture/schema";
import { FONTS } from "@arture/templates";
import { fitText } from "@/editor/text/fit";
import { ensureFont } from "@/lib/font-catalogue";
import { drag } from "@/video/timeline/drag";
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

// a shape pulled from one corner to the other; a press alone makes one of a handy size
export function shape(s: Session, e: PointerEvent, at: Locate) {
  const a = at(e);
  const node = shapeNode(s.shape, s.colors[0]);
  const name = (s.shape[0]!.toUpperCase() + s.shape.slice(1)).replaceAll("-", " ");
  const put = (x: number, y: number, w: number, h: number) => {
    const box = { x: Math.round(x), y: Math.round(y), w: Math.round(w), h: Math.round(h) };
    const size: [number, number] = [box.w, box.h];
    s.pick(
      add(s.photo, { type: "node", name, node: { ...node, w: box.w, h: box.h }, size, ...box }),
    );
    s.use("move");
  };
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
