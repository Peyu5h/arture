import type { Line, TextLayout } from "@arture/engine";
import type { NodeOf, TextRun } from "@arture/schema";
import { INDIC, SCRIPT_FALLBACK, scriptsIn } from "@/lib/indic-fonts";
import { type Box, fill, line, shadow } from "./pptx-shape";

type Text = NodeOf<"text">;
type Bit = { text: string; run: TextRun };
type Weights = [from: number, to: number] | null;
export type TextTools = {
  // the weights a family comes in, null for one we do not ship
  weights(run: TextRun): Promise<Weights>;
  descent(run: TextRun): number;
};

export const esc = (s: string) =>
  s
    // biome-ignore lint/suspicious/noControlCharactersInRegex: xml has no way to hold these
    .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\ufffe\uffff]/g, "")
    .replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);

const NAMES: Record<number, string> = {
  100: "Thin",
  200: "ExtraLight",
  300: "Light",
  500: "Medium",
  600: "SemiBold",
  800: "ExtraBold",
  900: "Black",
};

// office knows a family's regular and bold; its other weights are families of their own
export function named(family: string, weight: number, range: Weights) {
  const heavy = weight >= 600;
  if (!range) return { typeface: family, bold: heavy };
  const w = Math.min(range[1], Math.max(range[0], Math.round(weight / 100) * 100));
  if (w === 400 || w === 700) return { typeface: family, bold: w === 700 || heavy };
  return { typeface: `${family} ${NAMES[w]}`, bold: false };
}

const RTL = /[\u0590-\u08ff\ufb1d-\ufdff\ufe70-\ufefc]/;
const LTR = /[A-Za-z\u00c0-\u024f\u0370-\u03ff\u0400-\u04ff\u0900-\u0dff]/;
const rtl = (s: string) => {
  const first = [...s].find((c) => RTL.test(c) || LTR.test(c));
  return !!first && RTL.test(first);
};

function paragraphs(runs: readonly TextRun[]) {
  const out: Bit[][] = [[]];
  for (const run of runs)
    run.text.split("\n").forEach((text, i) => {
      if (i) out.push([]);
      if (text) out[out.length - 1]!.push({ text, run });
    });
  return out;
}

const plain = (s: string) => s.replace(/\s+/g, "").length;

// the layout's lines, handed out to the paragraphs they came from
function linesOf(paras: Bit[][], lines: Line[]) {
  let at = 0;
  return paras.map((bits) => {
    const from = at++;
    let left = plain(bits.map((b) => b.text).join(""));
    const take = (l: Line | undefined) => {
      left -= plain((l?.pieces ?? []).map((p) => p.text).join(""));
    };
    take(lines[from]);
    while (left > 0 && at < lines.length) take(lines[at++]);
    return lines.slice(from, at);
  });
}

function bitsOf(l: Line, back: boolean): Bit[] {
  const out: Bit[] = [];
  for (const { text, run } of back ? [...l.pieces].reverse() : l.pieces) {
    const last = out[out.length - 1];
    if (last?.run === run) last.text += text;
    else out.push({ text, run });
  }
  return out;
}

// where powerpoint puts the baseline in a line of exact height h, from its top: three quarters
// down, and tight lines keep the letters' own descent below it
export function baselineIn(h: number, size: number, descent: number) {
  return h >= size * 1.2 ? h * 0.75 : h - Math.min(h / 4, descent);
}

type Block = { bits: Bit[]; lines: Line[]; back: boolean; h: number; before: number };

// paragraphs with the line height and the space above that put every baseline where it is on the
// canvas. one that wraps stays whole while its lines step evenly, or goes in line by line
function blocks(n: Text, layout: TextLayout, tools: TextTools) {
  const paras = paragraphs(n.runs);
  const biggest = (l: Line) =>
    l.pieces.reduce(
      (most, p) => (p.run.size > most.size ? p.run : most),
      l.pieces[0]?.run ?? n.runs[n.runs.length - 1]!,
    );
  const out: Block[] = [];
  let bottom: number | null = null;
  let top = 0;
  const add = (bits: Bit[], lines: Line[], back: boolean, pitch: number, force: boolean) => {
    const [first] = lines as [Line];
    const run = biggest(first);
    const down = tools.descent(run);
    let h = pitch;
    if (bottom === null) {
      top = first.baseline - baselineIn(h, run.size, down);
      bottom = top;
    }
    const room = first.baseline - bottom;
    let before = room - baselineIn(h, run.size, down);
    if (before < -0.5) {
      if (!force) return false;
      h = Math.max(1, Math.min(room / 0.75, room + down));
      before = 0;
    }
    before = Math.max(0, before);
    out.push({ bits, lines, back, h, before });
    bottom += before + h * lines.length;
    return true;
  };
  for (const [i, lines] of linesOf(paras, layout.lines).entries()) {
    const bits = paras[i]!;
    const back = rtl(bits.map((b) => b.text).join(""));
    const steps = lines.slice(1).map((l, j) => l.baseline - lines[j]!.baseline);
    const pitch = steps[0] ?? lines[0]!.height;
    const even = steps.every((s) => Math.abs(s - pitch) < 0.5);
    if (even && add(bits, lines, back, pitch, lines.length === 1)) continue;
    for (const l of lines) add(bitsOf(l, back), [l], back, l.height, true);
  }
  return { out, top, height: (bottom ?? 0) - top };
}

// the words' own width with room for small differences between text engines, which must not
// change where a line breaks
function widthOf(all: Block[], n: Text) {
  const wide = Math.max(1, ...all.flatMap((b) => b.lines.map((l) => l.width)));
  let next = Number.POSITIVE_INFINITY;
  for (const { lines } of all)
    for (const [i, l] of lines.entries()) {
      const after = lines[i + 1]?.pieces;
      if (!after) continue;
      const gap = after.findIndex((p) => /^\s+$/.test(p.text));
      const word = after.slice(0, gap < 0 ? undefined : gap).reduce((s, p) => s + p.w, 0);
      next = Math.min(next, l.width + word);
    }
  const wraps = Number.isFinite(next);
  return { wraps, w: wraps ? Math.min((wide + Math.max(wide, next)) / 2, wide * 1.04) : n.w };
}

// how far down its box the words start
export function topOf(n: Text, height: number) {
  return n.valign === "middle" ? (n.h - height) / 2 : n.valign === "bottom" ? n.h - height : 0;
}

// the text as one box: where it goes in the layer's own space, and what is in it
export async function textBox(
  n: Text,
  layout: TextLayout,
  tools: TextTools,
  a: number,
  k: number,
): Promise<{ box: Box; xml: string }> {
  const { out, top: first, height } = blocks(n, layout, tools);
  const { wraps, w } = widthOf(out, n);
  const pt = (px: number) => Math.round(px * 75 * k);
  const inside = { x: 0, y: 0, w: n.w, h: n.h };
  const edge = n.strokes?.find((s) => s.width > 0 && s.paint.t === "solid");
  const look = async (run: TextRun, text: string) => {
    const { typeface, bold } = named(run.font, run.weight, await tools.weights(run));
    const script = scriptsIn(text)[0];
    const own = INDIC.some((f) => f.family === run.font);
    const far = script && !own ? SCRIPT_FALLBACK[script].family : typeface;
    const clear = run.color.length === 9 && run.color.endsWith("00");
    const flags = `${bold ? ' b="1"' : ""}${run.italic ? ' i="1"' : ""}${run.underline ? ' u="sng"' : ""}${run.spacing ? ` spc="${pt(run.spacing)}"` : ""}`;
    return `lang="en-US" sz="${Math.max(100, pt(run.size))}"${flags} kern="1200" dirty="0">${edge ? line(edge, a, k, inside, true) : ""}${clear ? "<a:noFill/>" : fill(run.color, a, 0, 0)}${shadow(n.effects, a, k)}<a:latin typeface="${esc(typeface)}"/><a:ea typeface="${esc(typeface)}"/><a:cs typeface="${esc(far)}"/>`;
  };
  const paras: string[] = [];
  for (const b of out) {
    const side = n.align === "justify" ? "left" : n.align;
    const algn = { left: b.back ? "r" : "l", center: "ctr", right: "r" }[side];
    const runs: string[] = [];
    for (const { text, run } of b.bits)
      runs.push(
        `<a:r><a:rPr ${await look(run, text)}</a:rPr><a:t>${esc(text.replace(/\t/g, " "))}</a:t></a:r>`,
      );
    const last = b.bits[b.bits.length - 1]?.run ?? n.runs[n.runs.length - 1]!;
    paras.push(
      `<a:p><a:pPr algn="${algn}"${b.back ? ' rtl="1"' : ""}><a:lnSpc><a:spcPts val="${pt(b.h)}"/></a:lnSpc><a:spcBef><a:spcPts val="${pt(b.before)}"/></a:spcBef></a:pPr>${runs.join("")}<a:endParaRPr ${await look(last, "")}</a:endParaRPr></a:p>`,
    );
  }
  const anchor = { top: "t", middle: "ctr", bottom: "b" }[n.valign];
  const x = n.align === "center" ? (n.w - w) / 2 : n.align === "right" ? n.w - w : 0;
  return {
    box: { x, y: topOf(n, layout.height) + first, w, h: height },
    xml: `<p:txBody><a:bodyPr wrap="${wraps ? "square" : "none"}" lIns="0" tIns="0" rIns="0" bIns="0" anchor="${anchor}"><a:noAutofit/></a:bodyPr><a:lstStyle/>${paras.join("")}</p:txBody>`,
  };
}
