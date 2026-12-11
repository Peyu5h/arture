import { layoutText } from "@arture/engine";
import type { NodeOf, TextRun } from "@arture/schema";

let ctx: CanvasRenderingContext2D | null = null;

// the box a text layer should take for new runs under its auto size mode
export function fitText(n: NodeOf<"text">, runs: TextRun[] = n.runs) {
  if (n.autoSize === "fixed") return {};
  ctx ??= document.createElement("canvas").getContext("2d");
  if (!ctx) return {};
  const l = layoutText(ctx, { ...n, runs });
  const h = Math.max(1, Math.ceil(l.height));
  return n.autoSize === "width" ? { w: Math.max(1, Math.ceil(l.width)), h } : { h };
}
