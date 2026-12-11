import type { NodeOf, Paint } from "@arture/schema";

type Box = NodeOf<"rect"> | NodeOf<"frame"> | NodeOf<"image">;

// svg path data for the node outlines the canvas renderer draws, in the node's own box
export function boxPath(n: Box) {
  const { w, h } = n;
  const r = n.radius ?? 0;
  const [a, b, c, d] = (typeof r === "number" ? [r, r, r, r] : r).map((v) =>
    Math.max(0, Math.min(v, w / 2, h / 2)),
  ) as [number, number, number, number];
  if (!a && !b && !c && !d) return `M0 0H${w}V${h}H0Z`;
  return `M${a} 0H${w - b}A${b} ${b} 0 0 1 ${w} ${b}V${h - c}A${c} ${c} 0 0 1 ${w - c} ${h}H${d}A${d} ${d} 0 0 1 0 ${h - d}V${a}A${a} ${a} 0 0 1 ${a} 0Z`;
}

export const ellipsePath = (w: number, h: number) =>
  `M0 ${h / 2}A${w / 2} ${h / 2} 0 1 0 ${w} ${h / 2}A${w / 2} ${h / 2} 0 1 0 0 ${h / 2}Z`;

// same end points as the renderer's css-angle linear gradient
export function gradientLine(p: Extract<Paint, { t: "linear" | "radial" }>, w: number, h: number) {
  const a = (((p.angle ?? 90) - 90) * Math.PI) / 180;
  const half = (Math.abs(w * Math.cos(a)) + Math.abs(h * Math.sin(a))) / 2;
  const dx = Math.cos(a) * half;
  const dy = Math.sin(a) * half;
  return { x1: w / 2 - dx, y1: h / 2 - dy, x2: w / 2 + dx, y2: h / 2 + dy };
}
