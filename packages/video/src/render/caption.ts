import { contrast, layoutText, setFont } from "@arture/engine";
import { scaleOf } from "../captions/lines";
import { type CaptionStyle, usualStyle } from "../captions/style";
import { shown, spokenAt, textOf } from "../captions/words";
import { fadeAt } from "../model/motion";
import { type CaptionClip, type Cut, endOf, type Project } from "../model/schema";
import type { Ctx } from "./compose";
import { plate, textNode } from "./text";

type Frame = Pick<Project, "w" | "h" | "fps">;
type Rect = { x: number; y: number; w: number; h: number };

// how thick the edge is that keeps bare words readable on any picture, against their size
const EDGE = 0.12;
// seconds the box takes from one word to the next
const GLIDE = 0.12;

export function captionsAt(cut: Cut, frame: number) {
  return cut.tracks.flatMap((t) => {
    if (t.kind !== "caption" || t.hidden) return [];
    const clip = t.clips.find((c) => frame < endOf(c));
    if (clip?.type !== "caption" || clip.start > frame) return [];
    return [{ clip, style: t.style ?? usualStyle(cut.project) }];
  });
}

// what to write at a moment, laid out and put in its place between the safe margins
function blockAt(ctx: Ctx, p: Frame, s: CaptionStyle, c: CaptionClip, at: number) {
  const words = shown(c);
  const said = spokenAt(words, at);
  const one = s.look === "one-word";
  const on = one ? words.slice(Math.max(0, said), said + 1) : words;
  if (!on.length) return null;
  const size = s.size * scaleOf(s);
  const pad = s.look === "boxed" || s.look === "highlight" ? [size * 0.36, size * 0.14] : [0, 0];
  const [px, py] = pad as [number, number];
  const safe = { w: p.w * (1 - s.margin * 2), h: p.h * (1 - s.margin * 2) };
  const [sx, sy] = [c.x ?? s.x, c.y ?? s.y];
  const caps = (t: string) => (s.look === "big" ? t.toLocaleUpperCase() : t);
  const texts = on.map((x) => caps(x.text));
  const node = evenOf(ctx, texts, {
    font: s.font,
    weight: s.weight,
    size,
    color: s.color,
    align: sx < 0.25 ? "left" : sx > 0.75 ? "right" : "center",
    w: safe.w - px * 2,
  });
  const { width, height, left } = layoutText(ctx, node);
  const [w, h] = [width + px * 2, height + py * 2];
  // a long word or a small frame: smaller rather than cut off
  const k = Math.min(1, safe.w / w, safe.h / h);
  return {
    node,
    texts,
    word: one ? 0 : said,
    // of the whole block; w and h are before k
    x: p.w * s.margin + (safe.w - w * k) * sx,
    y: p.h * s.margin + (safe.h - h * k) * sy,
    w,
    h,
    k,
    // from the block's corner to where the layout begins
    dx: px - left,
    dy: py,
    size,
    since: said < 0 ? 0 : at - words[said]!.from,
  };
}

// where the words are on the frame, for outlines and hit tests
export function captionBox(ctx: Ctx, p: Frame, s: CaptionStyle, c: CaptionClip, at: number) {
  const b = blockAt(ctx, p, s, c, at);
  return b && { x: b.x, y: b.y, w: b.w * b.k, h: b.h * b.k };
}

// `at` is the moment, counted in frames from the clip's start
export function drawCaption(ctx: Ctx, p: Frame, s: CaptionStyle, c: CaptionClip, at: number) {
  const alpha = fadeAt(c, at);
  const b = alpha > 0 ? blockAt(ctx, p, s, c, at) : null;
  if (!b) return;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(b.x, b.y);
  ctx.scale(b.k, b.k);
  if (s.look === "boxed") plate(ctx, { x: 0, y: 0, w: b.w, h: b.h }, s.box, b.size);
  ctx.translate(b.dx, b.dy);
  const pieces = piecesOf(ctx, b.node, b.texts);
  const write = (color: string, edge?: string) => {
    if (edge) {
      ctx.strokeStyle = edge;
      ctx.lineWidth = b.size * EDGE;
      ctx.lineJoin = "round";
      // every edge before any letter, so none cuts into the letter beside it
      for (const w of pieces) {
        setFont(ctx, w.run);
        ctx.strokeText(w.text, w.x, w.baseline);
      }
    }
    ctx.fillStyle = color;
    for (const w of pieces) {
      setFont(ctx, w.run);
      ctx.fillText(w.text, w.x, w.baseline);
    }
  };
  write(s.color, s.look === "boxed" ? undefined : inkOn(s.color));
  if (s.look === "highlight" && b.word >= 0) {
    const [now, before] = [rectOf(pieces, b.word, b.size), rectOf(pieces, b.word - 1, b.size)];
    const t = Math.min(1, b.since / (GLIDE * p.fps));
    const from = before?.y === now.y ? before : now;
    const mix = (key: keyof Rect) => from[key] + (now[key] - from[key]) * (1 - (1 - t) ** 3);
    plate(ctx, { x: mix("x"), y: mix("y"), w: mix("w"), h: mix("h") }, s.accent, b.size);
    // the letters change colour exactly where the box is
    ctx.clip();
    write(inkOn(s.accent));
  }
  ctx.restore();
}

const inkOn = (color: string) =>
  contrast(color, "#111111") >= contrast(color, "#ffffff") ? "#111111" : "#ffffff";

const RTL = /[\u0590-\u08ff\ufb1d-\ufdff\ufe70-\ufefc]/;

// every piece of the layout with the number of the word it is part of. a word and a piece need
// not match, so letters are counted in the order they are read
function piecesOf(ctx: Ctx, node: Node, texts: readonly string[]) {
  const rows = node.runs[0]!.text.split("\n");
  const ends: number[] = [];
  for (const t of texts) ends.push((ends.at(-1) ?? 0) + t.replace(/\s/g, "").length);
  let [word, seen] = [0, 0];
  return layoutText(ctx, node).lines.flatMap(({ pieces, baseline, top, height }, i) => {
    const back = RTL.test(rows[i]!.match(/\p{L}/u)?.[0] ?? "");
    return (back ? [...pieces].reverse() : pieces)
      .filter((p) => p.text.trim())
      .map((p) => {
        while (word < texts.length - 1 && seen >= ends[word]!) word++;
        seen += p.text.length;
        return { ...p, baseline, top, height, word };
      });
  });
}

function rectOf(pieces: ReturnType<typeof piecesOf>, word: number, size: number) {
  const own = pieces.filter((p) => p.word === word);
  const x = Math.min(...own.map((p) => p.x));
  const end = Math.max(...own.map((p) => p.x + p.w));
  const { top, height } = own[0] ?? { top: Number.NaN, height: 0 };
  // a little past the letters, but short of the ones beside them
  const more = size * 0.14;
  return { x: x - more, y: top, w: end - x + more * 2, h: height };
}

// the same line is drawn frame after frame, so its layout is kept
const nodes = new Map<string, Node>();
type Type = Parameters<typeof textNode>[0];
type Node = ReturnType<typeof textNode>;
function nodeOf(type: Type) {
  const key = JSON.stringify(type);
  let node = nodes.get(key);
  if (!node) {
    if (nodes.size > 50) nodes.clear();
    node = textNode(type);
    nodes.set(key, node);
  }
  return node;
}

// broken into as many rows as it takes, about as long as each other so no word is left alone, and
// only between words: the engine also breaks before a comma. kept by layout, which is made again
// when a typeface arrives
const even = new WeakMap<object, Node>();
function evenOf(ctx: Ctx, texts: readonly string[], type: Omit<Type, "text">): Node {
  const plain = nodeOf({ ...type, text: textOf(texts.map((text) => ({ text }))) });
  const layout = layoutText(ctx, plain);
  const known = even.get(layout);
  if (known) return known;
  setFont(ctx, plain.runs[0]!);
  ctx.letterSpacing = "0px";
  const packed = (width: number) => {
    const rows: string[] = [];
    for (const text of texts) {
      const longer = rows.length ? textOf([{ text: rows.at(-1)! }, { text }]) : text;
      if (rows.length && ctx.measureText(longer).width > width) rows.push(text);
      else rows[Math.max(0, rows.length - 1)] = longer;
    }
    return rows;
  };
  let rows = packed(type.w);
  for (let [low, high] = [0, type.w]; rows.length > 1 && high - low > type.size / 4; ) {
    const width = (low + high) / 2;
    const tighter = packed(width);
    if (tighter.length > rows.length) low = width;
    else [high, rows] = [width, tighter];
  }
  const node: Node = { ...textNode({ ...type, text: rows.join("\n") }), autoSize: "width" };
  even.set(layout, node);
  return node;
}
