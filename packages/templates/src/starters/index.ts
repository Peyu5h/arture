import { build, type Options, search } from "@arture/search";
import { SYNONYMS } from "./synonyms";
import type { Kind, Starter } from "./types";
import { VIDEOS } from "./videos";

export { KINDS, type Kind, type Starter } from "./types";
export const STARTERS: readonly Starter[] = [...VIDEOS];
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

// starters by what somebody wants to do, in any words. ideas are the names a model finds close to
// the query: they bring in what no word of it names
export function findStarters(query: string, filters?: Options["filters"], ideas: string[] = []) {
  const near = ideas.length
    ? search(made(), ideas.slice(0, 12).join(" "), { filters, limit: 12 }).hits
    : [];
  const top = near[0]?.score ?? 1;
  const r = search(made(), query, {
    filters,
    limit: 60,
    near: near.map(({ id, score }) => [id, score / top] as const),
  });
  return { found: r.hits.map((h) => byKey.get(h.id)!), sure: r.sure };
}
