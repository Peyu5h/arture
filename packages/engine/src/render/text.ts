import type { NodeOf, TextRun } from "@arture/schema";

type Ctx = CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D;
type Text = NodeOf<"text">;

export interface Piece {
  text: string;
  run: TextRun;
  x: number;
  w: number;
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
}

// families tried per character after a run's own font, like css fallback (currency signs, indian scripts)
let fallback = "";
export function setFontFallbacks(families: readonly string[]) {
  fallback = families.map((f) => `"${f}", `).join("");
  clearTextLayouts();
}

export const fontOf = (r: TextRun) =>
  `${r.italic ? "italic " : ""}${r.weight} ${r.size}px "${r.font}", ${fallback}sans-serif`;

// heights are measured from the baseline, and the canvas may have been left with another one
export function setFont(ctx: Ctx, r: TextRun) {
  ctx.font = fontOf(r);
  ctx.textBaseline = "alphabetic";
}

const RTL = /[֐-ࣿיִ-﷿ﹰ-ﻼ]/;
const LTR = /[A-Za-zÀ-ɏͰ-ϿЀ-ӿऀ-෿]/;
const segmenter =
  typeof Intl !== "undefined" && "Segmenter" in Intl
    ? new Intl.Segmenter(undefined, { granularity: "word" })
    : null;
const words = (s: string) =>
  segmenter ? [...segmenter.segment(s)].map((x) => x.segment) : s.split(/(\s+)/).filter(Boolean);

// a paragraph reads right to left when its first strong letter does
function rtl(text: string) {
  for (const ch of text) {
    if (RTL.test(ch)) return true;
    if (LTR.test(ch)) return false;
  }
  return false;
}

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

type Token = { text: string; run: TextRun; w: number; space: boolean; glue: boolean };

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
      .map(({ text, run, x, w }) => {
        setFont(ctx, run);
        const m = ctx.measureText(text);
        const up = m.actualBoundingBoxAscent ?? run.size * 0.72;
        const down = m.actualBoundingBoxDescent ?? 0;
        return { x, y: baseline - up, w, h: up + down };
      }),
  );
}

export function layoutText(ctx: Ctx, n: Text): TextLayout {
  const hit = layouts.get(n);
  if (hit) return hit;
  const wrap = n.autoSize !== "width";
  const lines: Line[] = [];
  let y = 0;
  let widest = 0;
  for (const para of paragraphs(n.runs)) {
    const tokens: Token[] = [];
    for (const seg of para) {
      ctx.font = fontOf(seg.run);
      ctx.letterSpacing = `${seg.run.spacing ?? 0}px`;
      words(seg.text).forEach((text, i) => {
        const space = /^\s+$/.test(text);
        const prev = tokens[tokens.length - 1];
        // a style change inside a word must not become a line break
        const glue = i === 0 && !!prev && !prev.space && !space;
        tokens.push({ text, run: seg.run, w: ctx.measureText(text).width, space, glue });
      });
    }
    const start = para[0]?.run ?? n.runs[n.runs.length - 1]!;
    const dir = rtl(para.map((s) => s.text).join(""));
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
      const pieces = (dir ? [...row].reverse() : row).map((t) => {
        const p = { text: t.text, run: t.run, x, w: t.w };
        x += t.w;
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
  const out = { lines, height: y, width: widest };
  layouts.set(n, out);
  return out;
}

export function drawText(ctx: Ctx, n: Text) {
  const { lines, height } = layoutText(ctx, n);
  const offset =
    n.valign === "middle" ? (n.h - height) / 2 : n.valign === "bottom" ? n.h - height : 0;
  ctx.textBaseline = "alphabetic";
  for (const line of lines)
    for (const p of line.pieces) {
      if (/^\s+$/.test(p.text) && !p.run.underline) continue;
      ctx.font = fontOf(p.run);
      ctx.letterSpacing = `${p.run.spacing ?? 0}px`;
      ctx.fillStyle = p.run.color;
      const base = offset + line.baseline;
      ctx.fillText(p.text, p.x, base);
      for (const s of n.strokes ?? []) {
        if (s.paint.t !== "solid" || s.width <= 0) continue;
        ctx.strokeStyle = s.paint.color;
        ctx.lineWidth = s.width;
        ctx.lineJoin = "round";
        ctx.strokeText(p.text, p.x, base);
      }
      if (p.run.underline) {
        const t = Math.max(1, p.run.size / 16);
        ctx.fillRect(p.x, base + p.run.size * 0.1, p.w, t);
      }
    }
}
