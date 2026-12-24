import { hugged, isBent, layoutText } from "@arture/engine";
import type { NodeOf, TextRun } from "@arture/schema";

let ctx: CanvasRenderingContext2D | null = null;

// the box a text layer should take for new runs under its auto size mode
export function fitText(n: NodeOf<"text">, runs: TextRun[] = n.runs) {
  ctx ??= document.createElement("canvas").getContext("2d");
  if (!ctx) return {};
  // a bent line takes the room of its letters, and that of one straight line when it stops
  if (isBent(n)) return hugged(ctx, { ...n, runs });
  if (n.autoSize === "fixed") return {};
  const l = layoutText(ctx, { ...n, runs });
  const h = Math.max(1, Math.ceil(l.height));
  return n.autoSize === "width" ? { w: Math.max(1, Math.ceil(l.width)), h } : { h };
}

// words that stand on one line, the only ones that can be bent
export function oneLine(n: NodeOf<"text">) {
  ctx ??= document.createElement("canvas").getContext("2d");
  return !!ctx && layoutText(ctx, n).lines.length === 1;
}

// the props that bend a line to so many degrees, or set it straight again
export function curved(n: NodeOf<"text">, degrees: number) {
  ctx ??= document.createElement("canvas").getContext("2d");
  const curve = degrees || undefined;
  return { curve: degrees || null, ...(ctx && hugged(ctx, { ...n, curve })) };
}
