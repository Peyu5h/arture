import type { Doc, Field, Index } from "./types";
import { words } from "./words";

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
  const read = docs.map((d) => named.map(([f]) => list(d.fields[f]).map(words)));
  const vocabulary = [...new Set(read.flat(3))].sort();
  const at = new Map(vocabulary.map((w, i) => [w, i]));
  const facets: Index["facets"] = {};
  for (const name of new Set(docs.flatMap((d) => Object.keys(d.facets ?? {})))) {
    const of = docs.map((d) => list(d.facets?.[name]));
    const values = [...new Set(of.flat())];
    facets[name] = { values, of: of.map((vs) => vs.map((v) => values.indexOf(v))) };
  }
  return {
    v: 1,
    weights: named,
    words: vocabulary,
    ids: docs.map((d) => d.id),
    text: read.map((fields) =>
      fields.map((parts) =>
        parts.flatMap((p, i) => [...(i ? [-1] : []), ...p.map((w) => at.get(w)!)]),
      ),
    ),
    facets,
    synonyms: Object.fromEntries(
      Object.entries(synonyms).map(([k, to]) => [words(k).join(" "), [...to]]),
    ),
  };
}
