import { change, type Layer, type LayerOf } from "@arture/photo";
import type { Node, NodeOf } from "@arture/schema";
import type { Board } from "@/editor/look-props";
import { fitText } from "@/editor/text/fit";
import type { Session } from "../session";

export type NodeLayer = LayerOf<"node">;
type Shape = NodeLayer["node"];
const round = (v: number) => Math.round(v * 100) / 100;

// the words or the shape of a layer the way the panels of a design know it: at 0, 0 and in its
// own px
export const nodeOf = (l: NodeLayer): Shape => ({
  ...l.node,
  id: l.id,
  x: 0,
  y: 0,
  w: l.size[0],
  h: l.size[1],
  rotation: 0,
});

// what a change to it does to the layer: the box grows with the words, and the side they are set
// to stays where it is
export function applied(l: NodeLayer, props: Record<string, unknown>): Partial<NodeLayer> {
  const was = nodeOf(l);
  const next = { ...was, ...props } as Shape;
  // null takes a setting away
  for (const [k, v] of Object.entries(props)) if (v === null) delete next[k as keyof Shape];
  const [kx, ky] = [l.w / l.size[0], l.h / l.size[1]];
  const [w, h] = [next.w * kx, next.h * ky];
  const align = next.type === "text" ? next.align : "left";
  const side = align === "center" ? 0 : align === "right" ? -0.5 : 0.5;
  // the middle of the new box from that of the old one, along the sides of the box
  const dx = "x" in props ? (next.x + next.w / 2 - was.w / 2) * kx : (w - l.w) * side;
  const dy = "y" in props ? (next.y + next.h / 2 - was.h / 2) * ky : (h - l.h) / 2;
  const t = (l.rotation * Math.PI) / 180;
  const x = l.x + l.w / 2 + dx * Math.cos(t) - dy * Math.sin(t) - w / 2;
  const y = l.y + l.h / 2 + dx * Math.sin(t) + dy * Math.cos(t) - h / 2;
  const node = { ...next, x: 0, y: 0 } as Shape;
  return {
    node,
    size: [Math.max(1, next.w), Math.max(1, next.h)],
    x: round(x),
    y: round(y),
    w: round(w),
    h: round(h),
  };
}

// lets the panels of a design work on a layer of a photo
export function boardOf(s: Session, l: NodeLayer): Board {
  return {
    setPreview: (_, props) =>
      s.try(props ? l.id : null, props ? (applied(l, props) as Partial<Layer>) : undefined),
    apply(label, ops) {
      s.try(null);
      for (const op of ops as { props: Partial<Node> }[])
        change(s.photo, l.id, applied(l, op.props), label);
    },
  };
}

// words whose side was pulled wrap anew instead of being stretched
export function widened(l: NodeLayer, w: number): Partial<NodeLayer> | null {
  if (l.node.type !== "text") return null;
  const wide = w / (l.w / l.size[0]);
  const node = { ...(nodeOf(l) as NodeOf<"text">), w: wide, autoSize: "height" as const };
  const { h = node.h } = fitText(node) as { h?: number };
  return { node: { ...node, h }, size: [wide, h], w, h: h * (l.h / l.size[1]) };
}
