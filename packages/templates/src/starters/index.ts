import { build, type Options, search } from "@arture/search";
import { meaning, type Words } from "@arture/search/meaning";
import { DOCS } from "./docs";
import { RESUMES } from "./resumes";
import { SYNONYMS } from "./synonyms";
import type { Kind, Starter } from "./types";

export { KINDS, type Kind, type Starter } from "./types";
export const STARTERS: readonly Starter[] = [...DOCS, ...RESUMES];
export const startersOf = (kind: Kind) => STARTERS.filter((s) => s.kind === kind);

const WEIGHTS = { title: 8, for: 6, occasion: 5, by: 5, note: 4, has: 4, group: 3, mood: 2 };
let index: ReturnType<typeof build> | undefined;
function made() {
  index ??= build(
    STARTERS.map(({ kind, id, title, note, group, about }) => {
      const [what = "", occasion = "", by = "", mood = "", has = ""] = about.split(" | ");
      return {
        id: `${kind}/${id}`,
        fields: { title, for: what, occasion, by, note, has, group, mood },
        facets: { kind, group },
      };
    }),
    WEIGHTS,
    SYNONYMS,
  );
  return index;
}
const byKey = new Map(STARTERS.map((s) => [`${s.kind}/${s.id}`, s]));

let near: { words: Words; to: ReturnType<typeof meaning> } | undefined;
function nearTo(words: Words, query: string) {
  if (near?.words !== words) {
    const entries = STARTERS.map(({ kind, id, title, note, about }) => {
      const [what = "", occasion = "", by = ""] = about.split(" | ");
      return { id: `${kind}/${id}`, parts: [title, note, what, occasion, by] };
    });
    near = { words, to: meaning(words, entries) };
  }
  return near.to(query);
}

// how near a file has to be to be offered at all, and how much its meaning counts beside its words
const LEAST = 0.42;
const SHARE = 0.35;

// starters by what somebody wants to do, in any words. with a table of meanings also those that
// no word of it names. sure counts the first ones, which have every word
export function findStarters(query: string, filters?: Options["filters"], words?: Words) {
  const { hits, sure } = search(made(), query, { filters, limit: 60 });
  const top = hits[0]?.score ?? 1;
  const said = new Map(hits.slice(sure).map((h) => [h.id, h.score / top]));
  const first = hits.slice(0, sure).map((h) => h.id);
  const close = words
    ? nearTo(words, query)
        .filter(([id]) => !first.includes(id) && fits(byKey.get(id)!, filters))
        .map(([id, n]) => ({ id, n, score: n * SHARE + (said.get(id) ?? 0) * (1 - SHARE) }))
        .sort((a, b) => b.score - a.score)
        .filter(({ id, n }, _, [best]) => said.has(id) || n > Math.max(LEAST, best!.n * 0.85))
        .map((x) => x.id)
    : [...said.keys()];
  return { found: [...first, ...close].map((id) => byKey.get(id)!), sure };
}
const fits = (s: Starter, filters: Options["filters"] = {}) =>
  (["kind", "group"] as const).every((f) => !filters[f] || filters[f] === s[f]);
