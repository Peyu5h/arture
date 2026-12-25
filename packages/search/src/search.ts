import type { Hit, Index, Options, Result } from "./types";
import { edits, stem, words } from "./words";

const FILLER = new Set(
  "a an and are at be for from i in is it make me my need of on or our some something that the this to want we with your".split(
    " ",
  ),
);
// how much a word counts by how it was read
const FIT = { stem: 0.9, start: 0.75, phrase: 0.5, synonym: 0.35, typo: [1, 0.7, 0.5] } as const;
// bm25: how fast repeats stop counting, and how much a long field dilutes a word
const [K, B] = [3, 0.3];
// an entry this close in meaning belongs to the answer, or this share of the closest
const NEAR = { least: 0.25, share: 0.6 };
// an entry that answers only some of the words needs this share of the best score
const WEAK = 0.3;

type Open = ReturnType<typeof open>;
const ready = new WeakMap<Index, Open>();

// what every search of an index shares, made the first time
function open({ weights, words: vocabulary, text }: Index) {
  const F = weights.length;
  const sizes = text.map((fields) => fields.map((f) => f.filter((w) => w >= 0).length));
  const means = weights.map((_, f) => sizes.reduce((sum, s) => sum + s[f]!, 0) / text.length || 1);
  const posts: { doc: number; field: number; worth: number }[][] = vocabulary.map(() => []);
  text.forEach((fields, doc) => {
    for (let field = 0; field < F; field++)
      for (const w of fields[field]!)
        if (w >= 0) {
          const long = 1 - B + (B * sizes[doc]![field]!) / means[field]!;
          posts[w]!.push({ doc, field, worth: weights[field]![1] / long });
        }
  });
  const stems = new Map<string, number[]>();
  vocabulary.forEach((w, i) => {
    const s = stem(w);
    stems.set(s, [...(stems.get(s) ?? []), i]);
  });
  return { posts, stems };
}

// the first word at or after w
function from(vocabulary: string[], w: string) {
  let [lo, hi] = [0, vocabulary.length];
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (vocabulary[mid]! < w) lo = mid + 1;
    else hi = mid;
  }
  return lo;
}

// the words of the index a typed word may stand for, and how well each fits
function reader(index: Index, stems: Open["stems"], typed: string[]) {
  const { words: all, synonyms } = index;
  const line = ` ${typed.join(" ")} `;
  const phrases = Object.keys(synonyms).filter((k) => k.includes(" ") && line.includes(` ${k} `));

  return (word: string, last: boolean, beside: string[]) => {
    const fits = new Map<number, number>();
    const add = (w: number, fit: number) => fits.set(w, Math.max(fit, fits.get(w) ?? 0));
    const same = (w: string, fit: number) => {
      for (const i of stems.get(stem(w)) ?? []) add(i, all[i] === w ? fit : fit * FIT.stem);
    };
    const reads = (w: string, fit: number) => {
      same(w, fit);
      const to = synonyms[w] ?? synonyms[stem(w)] ?? [];
      to.forEach((s, i) => {
        same(s, fit * FIT.synonym * (1 - i / (to.length * 3)));
      });
    };
    reads(word, 1);
    if (last || word.length > 3)
      for (let i = from(all, word); all[i]?.startsWith(word); i++)
        add(i, FIT.start * (last ? 0.6 + (0.4 * word.length) / all[i]!.length : 0.6));
    for (const k of phrases)
      if (k.split(" ").includes(word)) for (const to of synonyms[k]!) same(to, FIT.phrase);
    // "thumb nail" is a thumbnail
    for (const pair of beside) same(pair, 1);
    if (fits.size || word.length < 4) return fits;

    const max = word.length < 8 ? 1 : 2;
    const close = [...new Set([...all, ...Object.keys(synonyms)])]
      .map((w): [string, number] => [w, edits(word, w, max, last)])
      .filter(([, n]) => n <= max);
    const least = Math.min(...close.map(([, n]) => n));
    for (const [w, n] of close)
      if (n === least) reads(w, FIT.typo[n]! * (w[0] === word[0] ? 1 : 0.7));
    return fits;
  };
}

// does one field hold these words side by side
const holds = (fields: number[][], run: ReadonlySet<number>[]) =>
  fields.some((f) => f.some((_, i) => run.every((ok, j) => ok.has(f[i + j]!))));

export function search(index: Index, query: string, options: Options = {}): Result {
  let at = ready.get(index);
  if (!at) {
    at = open(index);
    ready.set(index, at);
  }
  const { stems, posts } = at;
  const { filters = {}, limit = 50, near = [] } = options;
  const { ids, weights, text, facets, words: all } = index;

  const asked = words(query);
  const telling = asked.filter((w) => !FILLER.has(w));
  const typed = telling.length ? telling : asked;
  const read = reader(index, stems, asked);
  // a word nothing answers to says nothing about the rest
  const terms = typed
    .map((w, i) => read(w, i === typed.length - 1, [typed[i - 1] + w, w + typed[i + 1]]))
    .filter((fits) => fits.size);

  const score = new Float32Array(ids.length);
  const answered = new Uint8Array(ids.length);
  const seen = new Uint32Array(ids.length);
  let most = 0;
  for (const fits of terms) {
    const sum = new Float32Array(ids.length);
    const [close, loose] = [new Set<number>(), new Set<number>()];
    for (const [w, fit] of fits)
      for (const { doc, field, worth } of posts[w]!) {
        sum[doc]! += fit * worth;
        seen[doc]! |= 1 << field;
        (fit >= FIT.stem ? close : loose).add(doc);
      }
    const n = close.size || loose.size;
    const rare = Math.log(1 + (ids.length - n + 0.5) / (n + 0.5));
    most += rare;
    sum.forEach((x, doc) => {
      if (!x) return;
      score[doc]! += (rare * x) / (x + K);
      answered[doc]!++;
    });
  }

  const run = (list: string[]) =>
    list.map((w) => new Set(stems.get(stem(w)) ?? (all.includes(w) ? [all.indexOf(w)] : [])));
  const quoted = [...query.matchAll(/"([^"]+)"/g)].map((m) => run(words(m[1]!)));
  const phrase = asked.length > 1 ? run(asked) : null;
  const meant = new Map(near);
  const floor = Math.max(NEAR.least, NEAR.share * Math.max(0, ...meant.values()));

  const found: (Hit & { doc: number; band: number })[] = [];
  let best = 0;
  ids.forEach((id, doc) => {
    if (quoted.some((q) => !holds(text[doc]!, q))) return;
    const sure = answered[doc] === terms.length && (terms.length > 0 || !asked.length);
    const close = meant.get(id) ?? 0;
    const means = !sure && close >= floor;
    if (!sure && !means && !answered[doc]) return;
    let worth = most ? score[doc]! / most : 0;
    if (sure && phrase && holds(text[doc]!, phrase)) worth *= 1.25;
    best = Math.max(best, worth);
    const matched = weights.flatMap(([f], i) => ((seen[doc]! >> i) & 1 ? [f] : []));
    if (means) matched.push("meaning");
    found.push({ id, score: worth + (means ? close : 0), matched, doc, band: sure ? 1 : 0 });
  });

  const wants = Object.entries(filters).flatMap(([f, v]) => {
    const values = v === undefined ? [] : typeof v === "string" ? [v] : v;
    return values.length
      ? [{ f, ok: new Set(values.map((x) => facets[f]?.values.indexOf(x))) }]
      : [];
  });
  const counts: Result["facets"] = Object.fromEntries(Object.keys(facets).map((f) => [f, {}]));
  const kept = found.filter((h) => {
    if (!h.band && h.score < best * WEAK) return false;
    const fails = wants.filter(({ f, ok }) => !facets[f]?.of[h.doc]?.some((v) => ok.has(v)));
    // a value is counted as if its own facet had no filter, so the others stay on offer
    for (const [f, { values, of }] of Object.entries(facets))
      if (fails.every((x) => x.f === f))
        for (const v of of[h.doc]!) counts[f]![values[v]!] = (counts[f]![values[v]!] ?? 0) + 1;
    return !fails.length;
  });
  kept.sort((a, b) => b.band - a.band || b.score - a.score || a.doc - b.doc);
  return {
    hits: kept.slice(0, limit).map(({ id, score, matched }) => ({ id, score, matched })),
    sure: kept.filter((h) => h.band).length,
    total: kept.length,
    facets: counts,
  };
}
