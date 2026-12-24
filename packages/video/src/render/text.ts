import { drawText, layoutText, setFont } from "@arture/engine";
import type { NodeOf } from "@arture/schema";
import { textMotionAt } from "../model/motion";
import type { ClipOf } from "../model/schema";
import type { Ctx } from "./compose";

// `at` is the moment, counted in frames from the clip's start
export function drawWords(ctx: Ctx, c: ClipOf<"text">, at: number) {
  const { node, left, width, height, pad } = block(ctx, c);
  const motion = textMotionAt(c, at);
  const { p, leaving } = motion ?? { p: 1, leaving: false };
  const type = motion?.type;
  const soft = 1 - (1 - p) ** 3;
  // up into place, and on upwards when it leaves
  const below = c.size * (leaving ? -0.6 : 0.6);
  if (type === "fade") ctx.globalAlpha *= p;
  if (type === "rise") {
    ctx.globalAlpha *= soft;
    ctx.translate(0, (1 - soft) * below);
  }
  if (type === "pop") {
    // a little past full size and back
    const k = Math.max(0.01, 1 + 2.7 * (p - 1) ** 3 + 1.7 * (p - 1) ** 2);
    ctx.globalAlpha *= Math.min(1, p * 4);
    ctx.scale(k, k);
  }
  const partly = type === "type-on" || type === "words";
  if (c.background && width) {
    ctx.save();
    if (partly) ctx.globalAlpha *= Math.min(1, p * 4);
    const [w, h] = [width + pad[0] * 2, height + pad[1] * 2];
    plate(ctx, { x: -w / 2, y: -h / 2, w, h }, c.background, c.size);
    ctx.restore();
  }
  ctx.translate(-left - width / 2, -height / 2);
  if (type === "type-on") typed(ctx, node, p);
  else if (type === "words") wordByWord(ctx, node, p, below);
  else drawText(ctx, node);
}

// a box behind words of a size
export function plate(
  ctx: Ctx,
  b: { x: number; y: number; w: number; h: number },
  color: string,
  size: number,
) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.roundRect(b.x, b.y, b.w, b.h, size * 0.12);
  ctx.fill();
}

const RTL = /[\u0590-\u08ff\ufb1d-\ufdff\ufe70-\ufefc]/;
const letters = (s: string) =>
  typeof Intl !== "undefined" && "Segmenter" in Intl
    ? [...new Intl.Segmenter(undefined, { granularity: "grapheme" }).segment(s)].map(
        (g) => g.segment,
      )
    : [...s];

// every piece of a text in the order it is read, with the number of the word it is part of
function* reading(ctx: Ctx, node: NodeOf<"text">) {
  let word = -1;
  for (const { pieces, baseline } of layoutText(ctx, node).lines) {
    const back = RTL.test(pieces.map((p) => p.text).join(""));
    let gap = true;
    for (const p of back ? [...pieces].reverse() : pieces) {
      if (!p.text.trim()) {
        gap = true;
        continue;
      }
      if (gap) word++;
      gap = false;
      yield { ...p, baseline, word, back };
    }
  }
}

// letters go where they will stay, so nothing shifts while the rest arrive
function typed(ctx: Ctx, node: NodeOf<"text">, p: number) {
  const all = [...reading(ctx, node)].map((w) => ({ ...w, letters: letters(w.text) }));
  let room = Math.round(p * all.reduce((n, w) => n + w.letters.length, 0));
  for (const w of all) {
    if (room <= 0) return;
    const text = w.letters.slice(0, room).join("");
    room -= w.letters.length;
    setFont(ctx, w.run);
    ctx.fillStyle = w.run.color;
    ctx.fillText(text, w.back ? w.x + w.w - ctx.measureText(text).width : w.x, w.baseline);
  }
}

// how many words are on their way at once
const SPREAD = 2.5;
function wordByWord(ctx: Ctx, node: NodeOf<"text">, p: number, below: number) {
  const all = [...reading(ctx, node)];
  const front = p * ((all.at(-1)?.word ?? 0) + SPREAD);
  const alpha = ctx.globalAlpha;
  for (const w of all) {
    const t = Math.max(0, Math.min(1, (front - w.word) / SPREAD));
    if (!t) continue;
    const soft = 1 - (1 - t) ** 3;
    ctx.globalAlpha = alpha * soft;
    setFont(ctx, w.run);
    ctx.fillStyle = w.run.color;
    ctx.fillText(w.text, w.x, w.baseline + (1 - soft) * below * 0.5);
  }
  ctx.globalAlpha = alpha;
}

type Type = Pick<ClipOf<"text">, "text" | "font" | "weight" | "size" | "color" | "align" | "w">;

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
  runs: [{ text: c.text, font: c.font, weight: c.weight, size: c.size, color: c.color }],
  align: c.align,
  valign: "top",
  lineHeight: 1.15,
  autoSize: "height",
});

// clips are replaced, not changed, so one engine text node per clip keeps its layout cached
const nodes = new WeakMap<object, NodeOf<"text">>();
function nodeOf(c: ClipOf<"text">) {
  let n = nodes.get(c);
  if (!n) {
    n = textNode(c);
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
