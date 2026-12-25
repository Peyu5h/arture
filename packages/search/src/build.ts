import type { Doc, Field, Index } from "./types";
import { stem, words } from "./words";

const list = (f: Field | undefined): readonly string[] =>
  f === undefined ? [] : typeof f === "string" ? [f] : f;

// weights name the searched fields, most telling highest. synonyms lead from what people type,
// a word or a phrase, to words the entries use
export function build(
  docs: readonly Doc[],
  weights: Record<string, number>,
  synonyms: Record<string, readonly string[]> = {},
): Index {
  const named = Object.entries(weights);
  const text = docs.map((d) =>
    named.map(([f]) =>
      list(d.fields[f])
        .map((part) => words(part).join(" "))
        .join(" | "),
    ),
  );
  const known = new Set(text.flat().flatMap((t) => t.split(" ").map(stem)));
  const facets: Index["facets"] = {};
  for (const name of new Set(docs.flatMap((d) => Object.keys(d.facets ?? {})))) {
    const of = docs.map((d) => list(d.facets?.[name]));
    const values = [...new Set(of.flat())];
    facets[name] = { values, of: of.map((vs) => vs.map((v) => values.indexOf(v))) };
  }
  return {
    v: 1,
    weights: named,
    ids: docs.map((d) => d.id),
    text,
    facets,
    // only what leads somewhere
    synonyms: Object.fromEntries(
      Object.entries(synonyms).flatMap(([k, to]) => {
        const found = to.filter((w) => known.has(stem(w)));
        return found.length ? [[words(k).join(" "), found]] : [];
      }),
    ),
  };
}
