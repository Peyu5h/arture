import type { NodeOf, TextRun } from "@arture/schema";
import type { Box } from "../ground";
import { bend, boxOf, isBent, type Letter } from "./bend";
import { arranged, levels, mirrored, rtl } from "./bidi";
import { held } from "./breaks";

type Ctx = CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D;
type Text = NodeOf<"text">;

export interface Piece extends Letter {
  // its place among the pieces of its line as they are read
  at: number;
  // what is written there, where another sign is drawn for it
  said?: string;
  // a letter of a bent line: how far below the line's baseline it starts, and its turn in radians
  y?: number;
  turn?: number;
}
export interface Line {
  pieces: Piece[];
  width: number;
  top: number;
  baseline: number;
  height: number;
}
export interface TextLayout {
  lines: Line[];
  height: number;
  width: number;
  // where the words start from the left
  left: number;
  // of the circle a bent line runs round, outside its letters
  across?: number;
}

// families tried per character after a run's own font, like css fallback (currency signs, indian scripts)
let fallback = "";
export function setFontFallbacks(families: readonly string[]) {
  fallback = families.map((f) => `"${f}", `).join("");
  clearTextLayouts();
}

export const fontOf = (r: TextRun) =>
  `${r.italic ? "italic " : ""}${r.weight} ${r.size}px "${r.font}", ${fallback}sans-serif`;

// heights are measured from the baseline, and the canvas may have been left with another one.
// letters keep their exact widths, which some systems round to whole px when text is small
export function setFont(ctx: Ctx, r: TextRun) {
  ctx.font = fontOf(r);
  ctx.textBaseline = "alphabetic";
  ctx.letterSpacing = `${r.spacing ?? 0}px`;
  ctx.textRendering = "geometricPrecision";
}

const segmenter = (granularity: "word" | "grapheme") =>
  typeof Intl !== "undefined" && "Segmenter" in Intl
    ? new Intl.Segmenter(undefined, { granularity })
    : null;
// made when the first text is laid out: the browser reads its language data for it
let byWord: Intl.Segmenter | null | undefined;
let byLetter: Intl.Segmenter | null | undefined;
const words = (s: string) => {
  byWord ??= segmenter("word");
  return byWord ? [...byWord.segment(s)].map((x) => x.segment) : s.split(/(\s+)/).filter(Boolean);
};
const signs = (s: string) => {
  byLetter ??= segmenter("grapheme");
  return byLetter ? [...byLetter.segment(s)].map((x) => x.segment) : [...s];
};

// css-like line boxes: each run brings half-leading around its own ascent and descent, and
// the line is as tall as the tallest of them, so the dom overlay and the canvas agree
function metrics(ctx: Ctx, run: TextRun, lineHeight: number) {
  setFont(ctx, run);
  const m = ctx.measureText("Hg");
  const a = m.fontBoundingBoxAscent ?? run.size * 0.8;
  const d = m.fontBoundingBoxDescent ?? run.size * 0.2;
  const half = (run.size * lineHeight - (a + d)) / 2;
  return { above: a + half, below: d + half };
}

type Token = {
  text: string;
  run: TextRun;
  w: number;
  space: boolean;
  glue: boolean;
  level: number;
};

export const read = (line: Line) => line.pieces.toSorted((a, b) => a.at - b.at);

function paragraphs(runs: readonly TextRun[]) {
  const out: { text: string; run: TextRun }[][] = [[]];
  for (const run of runs)
    run.text.split("\n").forEach((part, i) => {
      if (i > 0) out.push([]);
      out[out.length - 1]!.push({ text: part, run });
    });
  return out;
}

// nodes are immutable objects, so a layout is cached per node until fonts change
let layouts = new WeakMap<object, TextLayout>();
export function clearTextLayouts() {
  layouts = new WeakMap();
}

// the boxes the letters themselves fill, line by line; type set tight shares line boxes, not ink
export function inkOf(ctx: Ctx, n: Text) {
  return layoutText(ctx, n).lines.flatMap(({ pieces, baseline }) =>
    pieces
      .filter((p) => p.text.trim())
      .map((p) => {
        setFont(ctx, p.run);
        const m = ctx.measureText(p.text);
        const up = m.actualBoundingBoxAscent ?? p.run.size * 0.72;
        const box = boxOf(p, up, m.actualBoundingBoxDescent ?? 0);
        return { ...box, y: baseline + box.y };
      }),
  );
}

export function capHeight(ctx: Ctx, r: TextRun) {
  setFont(ctx, r);
  return ctx.measureText("H").actualBoundingBoxAscent ?? r.size * 0.72;
}

// one line, letter by letter with its kerning, laid round a circle
function bentLayout(ctx: Ctx, n: Text): TextLayout {
  const dir = rtl(n.runs.map((r) => r.text).join(""));
  const letters: Letter[] = [];
  let [end, spacing, cap, height] = [0, 0, 0, 0];
  for (const run of dir ? [...n.runs].reverse() : n.runs) {
    const m = metrics(ctx, run, n.lineHeight);
    height = Math.max(height, m.above + m.below);
    cap = Math.max(cap, capHeight(ctx, run));
    spacing = run.spacing ?? 0;
    const wide = (s: string) => ctx.measureText(s).width;
    // joined scripts keep whole words, since a letter alone changes its shape
    const parts = dir ? words(run.text).reverse() : signs(run.text);
    let said = "";
    for (const text of parts) {
      said += text;
      const w = wide(text);
      letters.push({ text, run, x: end + wide(said) - w, w: w - spacing });
    }
    end += wide(run.text);
  }
  const round = bend(letters, { width: end - spacing, curve: n.curve ?? 0, cap, height });
  const free = n.w - round.width;
  const left = n.align === "center" ? free / 2 : n.align === "right" ? free : 0;
  const pieces = round.letters.map((p, i) => {
    return { ...p, at: dir ? -i : i, x: p.x + left + round.width / 2 };
  });
  const { width, height: tall, across } = round;
  const line = { pieces, width, top: 0, baseline: 0, height: tall };
  return { lines: [line], width, height: tall, left, across };
}

export function layoutText(ctx: Ctx, n: Text): TextLayout {
  let out = layouts.get(n);
  if (!out) {
    out = isBent(n) ? bentLayout(ctx, n) : straightLayout(ctx, n);
    layouts.set(n, out);
  }
  return out;
}

function straightLayout(ctx: Ctx, n: Text): TextLayout {
  const wrap = n.autoSize !== "width";
  const lines: Line[] = [];
  let y = 0;
  let widest = 0;
  for (const para of paragraphs(n.runs)) {
    const tokens: Token[] = [];
    for (const seg of para) {
      setFont(ctx, seg.run);
      words(seg.text).forEach((text, i) => {
        const space = /^\s+$/.test(text);
        const prev = tokens[tokens.length - 1];
        // a style change inside a word must not become a line break
        const glue = i === 0 && !!prev && !prev.space && !space;
        const w = ctx.measureText(text).width;
        tokens.push({ text, run: seg.run, w, space, glue, level: 0 });
      });
    }
    const start = para[0]?.run ?? n.runs[n.runs.length - 1]!;
    const dir = rtl(para.map((s) => s.text).join(""));
    const said = tokens.map((t) => t.text);
    const depth = levels(said, dir);
    held(said).forEach((yes, i) => {
      const t = tokens[i]!;
      t.glue ||= yes;
      t.level = depth[i]!;
    });
    let row: Token[] = [];
    let rowW = 0;
    let broke = false;
    const flush = () => {
      while (row.length > 1 && row[row.length - 1]!.space) rowW -= row.pop()!.w;
      // tight lines may end above their own baseline
      let above = Number.NEGATIVE_INFINITY;
      let below = Number.NEGATIVE_INFINITY;
      for (const r of row.length ? row.map((t) => t.run) : [start]) {
        const m = metrics(ctx, r, n.lineHeight);
        above = Math.max(above, m.above);
        below = Math.max(below, m.below);
      }
      const free = n.w - rowW;
      const align = n.align === "justify" ? (dir ? "right" : "left") : n.align;
      let x = align === "center" ? free / 2 : align === "right" ? free : 0;
      if (dir && n.align === "left") x = free;
      const pieces = arranged(row.map((t, at) => ({ ...t, at }))).map((t) => {
        const text = t.level === 1 ? mirrored(t.text) : t.text;
        const { run, w, at } = t;
        const p: Piece = { text, run, x, w, at, ...(text !== t.text && { said: t.text }) };
        x += w;
        return p;
      });
      lines.push({ pieces, width: rowW, top: y, baseline: y + above, height: above + below });
      widest = Math.max(widest, rowW);
      y += above + below;
      row = [];
      rowW = 0;
    };
    for (let i = 0; i < tokens.length; ) {
      // a word is a token plus any glued to it
      let j = i + 1;
      while (j < tokens.length && tokens[j]!.glue) j++;
      const word = tokens.slice(i, j);
      const w = word.reduce((s, t) => s + t.w, 0);
      const lead = word[0]!.space;
      if (wrap && row.length && !lead && rowW + w > n.w) {
        flush();
        broke = true;
      }
      // spaces where a line wrapped are dropped, as css does
      if (!(lead && broke && row.length === 0)) {
        row.push(...word);
        rowW += w;
      }
      i = j;
    }
    flush();
  }
  const left = Math.min(...lines.map((l) => l.pieces[0]?.x ?? 0));
  return { lines, height: y, width: widest, left };
}

// how far down its box the words start
export function topOf(n: Text, { height }: TextLayout) {
  return n.valign === "middle" ? (n.h - height) / 2 : n.valign === "bottom" ? n.h - height : 0;
}

// the box that just holds the words, on one line and where they are now, turned layers included
export function hugged(ctx: Ctx, n: Text): Box {
  const free = { ...n, autoSize: "width" as const };
  const l = layoutText(ctx, free);
  const [w, h] = [Math.max(1, Math.ceil(l.width)), Math.max(1, Math.ceil(l.height))];
  const side = n.align === "center" ? 0.5 : n.align === "right" ? 1 : 0;
  // the middle of the new box, from the middle of the old one
  const dx = (n.w - w) * side + (w - n.w) / 2;
  const dy = topOf(n, { ...l, height: h }) + (h - n.h) / 2;
  const a = (n.rotation * Math.PI) / 180;
  const round = (v: number) => Math.round(v * 100) / 100;
  return {
    x: round(n.x + n.w / 2 + dx * Math.cos(a) - dy * Math.sin(a) - w / 2),
    y: round(n.y + n.h / 2 + dx * Math.sin(a) + dy * Math.cos(a) - h / 2),
    w,
    h,
  };
}
