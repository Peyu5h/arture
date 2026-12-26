import { layoutText } from "@arture/engine";
import type { NodeOf } from "@arture/schema";
import { motionAt } from "../model/motion";
import type { ClipOf } from "../model/schema";
import { heldBy } from "../model/style";
import { arrive, sway } from "./arrive";
import type { Ctx } from "./compose";
import { write } from "./write";

type Text = ClipOf<"text">;
// these bring the words themselves in bit by bit, so the box behind them does not wait
const PARTLY = new Set(["type-on", "words", "typewriter", "track", "count", "draw"]);

// `at` is the moment, counted in frames from the clip's start
export function drawWords(ctx: Ctx, c: Text, at: number, fps = 30) {
  const b = block(ctx, c);
  const { left, width, height, pad } = b;
  const box = { w: width + pad[0] * 2, h: height + pad[1] * 2 };
  const motion = motionAt(c, at);
  const partly = !!motion && (PARTLY.has(motion.type) || !!motion.by);
  ctx.translate(b.dx, b.dy);
  sway(ctx, c.loop, at, c.size);
  arrive(ctx, partly ? null : motion, box, c.size, () => {
    if (c.background && width) {
      ctx.save();
      if (partly) ctx.globalAlpha *= Math.min(1, motion.p * 4);
      const place = { x: -box.w / 2, y: -box.h / 2, ...box };
      plate(ctx, place, c.background, c.size, c.radius);
      ctx.restore();
    }
    ctx.translate(-left - width / 2, -height / 2);
    write(ctx, c, b.node, { at, fps, motion: partly ? motion : null, drawn: motion });
  });
}

// a box behind words of a size
export function plate(
  ctx: Ctx,
  b: { x: number; y: number; w: number; h: number },
  color: string,
  size: number,
  radius = 0.12,
) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.roundRect(b.x, b.y, b.w, b.h, Math.min(size * radius, b.h / 2, b.w / 2));
  ctx.fill();
}

type Type = Pick<Text, "text" | "font" | "weight" | "size" | "color" | "align" | "w"> &
  Partial<Pick<Text, "italic" | "caps" | "spacing" | "lineHeight">>;

// the engine lays out and draws its own text nodes
export const textNode = (c: Type): NodeOf<"text"> => ({
  id: "text",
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
  runs: [
    {
      text: c.caps ? c.text.toLocaleUpperCase() : c.text,
      font: c.font,
      weight: c.weight,
      size: c.size,
      color: c.color,
      ...(c.italic && { italic: true }),
      ...(c.spacing && { spacing: c.spacing * c.size }),
    },
  ],
  align: c.align,
  valign: "top",
  lineHeight: c.lineHeight ?? 1.15,
  autoSize: "height",
});

// clips are replaced, not changed, so one engine text node per clip keeps its layout cached
const nodes = new WeakMap<object, NodeOf<"text">>();
function nodeOf(c: Text) {
  let n = nodes.get(c);
  if (!n) {
    n = textNode(c);
    nodes.set(c, n);
  }
  return n;
}

// the words themselves, without the empty space the wrap width leaves beside them. dx and dy go
// from the clip's x and y to the middle of the box
export function block(ctx: Ctx, c: Text) {
  const node = nodeOf(c);
  const layout = layoutText(ctx, node);
  // the space after the last letter is not part of the words
  const width = Math.max(0, layout.width - (c.spacing ?? 0) * c.size);
  const { height } = layout;
  const free = c.w - layout.width;
  const left = c.align === "left" ? 0 : c.align === "right" ? free : free / 2;
  const x = (c.pad ?? 0.32) * c.size;
  const pad: [number, number] = c.background ? [x, x * 0.375] : [0, 0];
  const [ax, ay] = heldBy(c.anchor);
  const [dx, dy] = [-ax * (width / 2 + pad[0]), -ay * (height / 2 + pad[1])];
  return { node, left, width, height, pad, dx, dy };
}
