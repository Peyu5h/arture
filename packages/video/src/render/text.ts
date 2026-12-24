import { drawText, layoutText } from "@arture/engine";
import type { NodeOf } from "@arture/schema";
import type { ClipOf } from "../model/schema";
import type { Ctx } from "./compose";

export function drawWords(ctx: Ctx, c: ClipOf<"text">) {
  const { node, left, width, height, pad } = block(ctx, c);
  if (c.background && width) {
    ctx.fillStyle = c.background;
    ctx.beginPath();
    const [px, py] = pad;
    ctx.roundRect(
      -width / 2 - px,
      -height / 2 - py,
      width + px * 2,
      height + py * 2,
      c.size * 0.12,
    );
    ctx.fill();
  }
  ctx.translate(-left - width / 2, -height / 2);
  drawText(ctx, node);
}

// clips are replaced, not changed, so one engine text node per clip keeps its layout cached
const nodes = new WeakMap<object, NodeOf<"text">>();
function nodeOf(c: ClipOf<"text">) {
  let n = nodes.get(c);
  if (!n) {
    n = {
      id: c.id,
      type: "text",
      parentId: null,
      index: "a0",
      x: 0,
      y: 0,
      w: c.w,
      h: 0,
      rotation: 0,
      opacity: 1,
      visible: true,
      locked: false,
      sizingW: "fixed",
      sizingH: "hug",
      runs: [{ text: c.text, font: c.font, weight: c.weight, size: c.size, color: c.color }],
      align: c.align,
      valign: "top",
      lineHeight: 1.15,
      autoSize: "height",
    };
    nodes.set(c, n);
  }
  return n;
}

// the words themselves, without the empty space the wrap width leaves beside them
export function block(ctx: Ctx, c: ClipOf<"text">) {
  const node = nodeOf(c);
  const { width, height } = layoutText(ctx, node);
  const free = c.w - width;
  const left = c.align === "left" ? 0 : c.align === "right" ? free : free / 2;
  const pad = c.background ? [c.size * 0.32, c.size * 0.12] : [0, 0];
  return { node, left, width, height, pad: pad as [number, number] };
}
