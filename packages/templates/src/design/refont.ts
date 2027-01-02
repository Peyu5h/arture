import { type DocStore, layoutText } from "@arture/engine";
import type { NodeOf, Op, TextRun } from "@arture/schema";
import { type Face, PAIRINGS, type Pairing } from "./type";

export type Measure = Parameters<typeof layoutText>[0];
type Script = Pairing["script"];
export type Faces = { heading: Face; body: Face; script?: Script; latin?: Face | undefined };

const SCRIPTS: [Script | "other", RegExp][] = [
  ["devanagari", /[ऀ-ॿ]/],
  ["bengali", /[ঀ-৿]/],
  ["gurmukhi", /[਀-੿]/],
  ["gujarati", /[઀-૿]/],
  ["tamil", /[஀-௿]/],
  ["telugu", /[ఀ-౿]/],
  ["kannada", /[ಀ-೿]/],
  ["malayalam", /[ഀ-ൿ]/],
  // no pairing holds these, so they keep the face they came with
  [
    "other",
    /[\p{Script=Arabic}\p{Script=Hebrew}\p{Script=Thai}\p{Script=Sinhala}\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Hangul}]/u,
  ],
];
export const scriptOf = (s: string): Script | "other" =>
  SCRIPTS.find(([, re]) => re.test(s))?.[0] ?? "latin";

export const pairingFaces = (p: Pairing): Faces => ({
  heading: p.display,
  body: p.text,
  script: p.script,
  latin: p.latin,
});

const fits = (ctx: Measure, n: NodeOf<"text">, runs: TextRun[]) => {
  const l = layoutText(ctx, { ...n, runs });
  return l.height <= n.h + 2 && l.lines.every((x) => x.width <= n.w + 2);
};

// shrinks a fixed box's runs until they fit again, as a new face can be wider;
// a box that overflowed before is left for the design check to flag
function shrink(ctx: Measure, n: NodeOf<"text">, runs: TextRun[]) {
  if (!fits(ctx, n, n.runs)) return runs;
  for (let i = 0; i < 12; i++) {
    if (fits(ctx, n, runs)) break;
    runs = runs.map((r) => ({ ...r, size: Math.max(8, Math.floor(r.size * 0.94)) }));
  }
  return runs;
}

// the largest sizes take the heading face and the rest the body. runs in another script
// keep their font so they never lose their glyphs; latin beside an indian script pairing
// takes its latin face. base ops (a restyle) get their runs refonted in place
export function refont(
  store: DocStore,
  pageId: string,
  f: Faces,
  base: Op[] = [],
  ctx?: Measure,
): Op[] {
  const texts = store.descendants(pageId).flatMap((id) => {
    const n = store.get(id);
    return n?.type === "text" ? [n] : [];
  });
  const top = Math.max(0, ...texts.flatMap((n) => n.runs.map((r) => r.size)));
  const script = f.script ?? "latin";
  const face = (r: TextRun): TextRun => {
    const s = scriptOf(r.text);
    const big = r.size >= top * 0.6;
    const to =
      s === script ? (big ? f.heading : f.body) : s === "latin" ? (f.latin ?? f.body) : undefined;
    return to ? { ...r, font: to.family, weight: to.weight } : r;
  };
  const ops = [...base];
  for (const n of texts) {
    const at = ops.findIndex((o) => o.op === "update" && o.id === n.id && "runs" in o.props);
    const prev = at < 0 ? undefined : (ops[at] as Extract<Op, { op: "update" }>);
    let runs = ((prev?.props.runs as TextRun[] | undefined) ?? n.runs).map(face);
    if (ctx && n.autoSize === "fixed") runs = shrink(ctx, n, runs);
    const op: Op = { op: "update", id: n.id, props: { ...prev?.props, runs } };
    if (prev) ops[at] = op;
    else ops.push(op);
  }
  return ops;
}

// the pairings that suit a page: latin ones, and those for the other scripts on it
export function pairingsFor(store: DocStore, pageId: string) {
  const scripts = new Set<Script | "other">(["latin"]);
  for (const id of store.descendants(pageId)) {
    const n = store.get(id);
    if (n?.type === "text") for (const r of n.runs) scripts.add(scriptOf(r.text));
  }
  return PAIRINGS.filter((p) => scripts.has(p.script));
}

export function applyPairing(store: DocStore, pageId: string, p: Pairing, ctx?: Measure): Op[] {
  return refont(store, pageId, pairingFaces(p), [], ctx);
}
