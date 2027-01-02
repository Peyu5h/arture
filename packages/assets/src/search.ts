import { COLOURS, type Colour } from "./colour";
import { readName } from "./concept";
import { SHAPES } from "./shapes";
import { SYN } from "./synonyms";
import type { Kind, Library, Related, Style } from "./types";
import { STYLES } from "./types";
import { KIND_USE, SHAPE_USE } from "./use";

export type Entry = {
  id: string;
  name: string;
  set: string;
  kind: Kind;
  style: Style;
  chunk: number;
  // the thing drawn, shared by every set that draws it
  idea: string;
  plain: boolean;
  // one of five skin tones of a sticker that also comes in yellow
  tone: boolean;
  words: string[];
  tags: string[];
  group: string[];
  // where it belongs on a page
  use: string;
  // width over height
  ratio: number;
  // main colours; none when it takes the colour you give it
  colours: Colour[];
  // a picture rather than a drawing, and the colour it was rendered in where that can change
  photo: boolean;
  from?: string | undefined;
  rank: number;
};
export type Options = {
  kind?: Kind | undefined;
  set?: string | undefined;
  style?: Style | undefined;
  // part of a use ("corner", "background") and a colour name
  use?: string | undefined;
  colour?: string | undefined;
  // the semantic answer to this query, once it is known
  related?: Related | undefined;
  // only what will not move: for a list still waiting for its semantic answer
  sure?: boolean | undefined;
};

const NONE: string[] = [];
const PLAIN: Colour[] = [];
const split = (s: string | undefined) => s?.split(/[ ,]+/).filter(Boolean) ?? [];

// flattens the library rows once; shapes come first so they win ties
export function entries(lib: Library): Entry[] {
  const out: Entry[] = SHAPES.map((s, i) => ({
    id: `shape:${s.name}`,
    name: s.name,
    set: "shapes",
    kind: "shape",
    style: s.stroke ? "line" : "fill",
    chunk: -1,
    idea: s.name,
    plain: true,
    tone: false,
    words: s.name.split(" "),
    tags: [s.cat, ...split(s.tags)],
    group: NONE,
    use: SHAPE_USE[s.cat],
    ratio: 1,
    colours: PLAIN,
    photo: false,
    rank: i,
  }));
  const tags = new Map(Object.entries(lib.tags ?? {}).map(([idea, t]) => [idea, split(t)]));
  const groups = lib.sets.map((s) => s.cats?.map(split) ?? []);
  for (const [name, si, st, chunk, cat = -1, ratio = 100, mask = 0, from = -1] of lib.items) {
    const set = lib.sets[si]!;
    const read = readName(name);
    out.push({
      ...read,
      // one drawing in another colouring is no lesser version of it
      plain: read.plain || set.id === "arture" || Boolean(set.photo),
      id: `${set.id}:${name}`,
      name,
      set: set.id,
      kind: set.kind,
      style: STYLES[st]!,
      chunk,
      tags: tags.get(read.idea) ?? NONE,
      group: groups[si]![cat] ?? NONE,
      use:
        ((set.id === "arture" || set.photo) && set.cats?.[cat]) ||
        (set.id === "doodles" ? "drawing of people" : KIND_USE[set.kind]),
      ratio: ratio / 100,
      colours: mask ? COLOURS.filter((_, i) => (mask >> i) & 1) : PLAIN,
      photo: Boolean(set.photo),
      from: set.from?.[from],
      rank: SHAPES.length + si,
    });
  }
  return out;
}

// how well one word fits an entry: its name first, then what it is filed under. only a word
// being typed may match the start of another one
function grade(e: Entry, term: string, typed: boolean) {
  let best = 0;
  for (const w of e.words)
    if (w === term) return 80 + 20 / e.words.length;
    else if (typed) best = Math.max(best, w.startsWith(term) ? 75 : w.includes(term) ? 10 : 0);
  const at = e.tags.indexOf(term);
  if (at >= 0) return Math.max(best, 70 - at);
  if (typed && term.length > 2 && e.tags.some((t) => t.startsWith(term))) best = Math.max(best, 40);
  return best || (e.group.includes(term) ? 35 : (e.colours as string[]).includes(term) ? 30 : 0);
}

const SURE = 25;
// below this, or this share of the best, the nearest thing is just the least wrong one
const NEAR = { idea: 0.27, shape: 0.3, share: 0.65 };
const FILLER = new Set("a an and are at for in is my of on or our the to we with your".split(" "));

// a term, its singular, and the words it stands for at half strength
function matcher(term: string) {
  const one = term.length > 3 && term.endsWith("s") ? term.slice(0, -1) : term;
  const means = SYN[term] ?? SYN[one] ?? [];
  return (e: Entry) =>
    Math.max(
      grade(e, term, true),
      one === term ? 0 : grade(e, one, false),
      ...means.map((w, i) => (grade(e, w, false) - i) / 2),
    );
}

// bands never mix, so a semantic answer that arrives late only adds below what is on screen
const BAND = { sure: 3, related: 2, more: 1, loose: 0 } as const;

export function search(all: readonly Entry[], query: string, options: Options = {}, limit = 240) {
  const q = query.trim().toLowerCase();
  const { kind, set, style, use, colour, related, sure } = options;
  const pool = all.filter(
    (e) =>
      (!kind || e.kind === kind) &&
      (!set || e.set === set) &&
      (!style || e.style === style) &&
      (!use || e.use.includes(use)) &&
      (!colour || !e.colours.length || (e.colours as string[]).includes(colour)),
  );
  if (!q) return { hits: pool.slice(0, limit), sure: pool.length, total: pool.length };
  const typed = q.split(/[\s,-]+/).filter(Boolean);
  const telling = typed.filter((t) => !FILLER.has(t));
  const terms = (telling.length ? telling : typed).map(matcher);
  const phrase = typed.join(" ");
  const ideas = new Map(related?.ideas);
  const shapes = new Map(related?.shapes);
  const floor = (related?.ideas[0]?.[1] ?? 0) * NEAR.share;

  const scored: { e: Entry; band: number; score: number }[] = [];
  for (const e of pool) {
    const fits = terms.map((t) => t(e));
    const mean = fits.reduce((a, b) => a + b, 0) / fits.length;
    const close = (e.kind === "shape" ? shapes : ideas).get(e.idea) ?? 0;
    const near = close >= Math.max(floor, e.kind === "shape" ? NEAR.shape : NEAR.idea) ? close : 0;
    const named = e.idea === phrase ? (e.plain ? 120 : 60) : e.idea.startsWith(phrase) ? 30 : 0;
    const band = fits.every((f) => f >= SURE) ? BAND.sure : near ? BAND.related : BAND.loose;
    const score = band === BAND.related ? near * 400 + mean : named + mean;
    if (score) scored.push({ e, band, score: score - e.name.length * 0.5 - e.rank * 0.01 });
  }
  const order = () => scored.sort((a, b) => b.band - a.band || b.score - a.score);
  // the same drawing from another set, or a woman beside a man doing the same, waits its turn:
  // the first rows show different things
  const seen = new Map<string, number>();
  for (const s of order()) {
    const what = s.e.idea.replace(/^(wo)?man |^person /, "");
    const n = seen.get(what) ?? 0;
    seen.set(what, n + 1);
    s.score -= n * 6 + (s.e.plain ? 0 : 8);
    const repeat = n > 2 && !s.e.words.some((w) => w.startsWith(typed[0]!));
    if (s.band > BAND.more && (repeat || s.e.tone)) s.band = BAND.more;
  }
  const list = order().filter((s) => !sure || s.band === BAND.sure);
  return {
    hits: list.slice(0, limit).map((s) => s.e),
    sure: list.filter((s) => s.band === BAND.sure).length,
    total: list.length,
  };
}
