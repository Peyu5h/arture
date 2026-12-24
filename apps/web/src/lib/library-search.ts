import { entries, Related, search } from "@arture/assets";
import { z } from "zod";

const Answer = z.discriminatedUnion("ok", [
  Related.extend({ ok: z.literal(true) }),
  z.object({ ok: z.literal(false), error: z.string() }),
]);
const REST = 60_000;
const answers = new Map<string, Promise<Related | undefined>>();
let restUntil = 0;

// what a query is about, or nothing when the server cannot say. one failure rests the feature
// for a minute, so a server without a key costs a single request
export function relatedTo(query: string): Promise<Related | undefined> {
  const q = query.trim().toLowerCase().slice(0, 80);
  const known = answers.get(q);
  if (known) return known;
  if (!q || Date.now() < restUntil) return Promise.resolve(undefined);
  const answer = fetch(`/api/library/related?q=${encodeURIComponent(q)}`, {
    signal: AbortSignal.timeout(2500),
  })
    .then(async (r) => {
      const a = Answer.parse(await r.json());
      if (!a.ok) throw new Error(a.error);
      return a;
    })
    .catch(() => {
      restUntil = Date.now() + REST;
      answers.delete(q);
      return undefined;
    });
  answers.set(q, answer);
  return answer;
}

const SHAPES = entries({ v: 1, sets: [], items: [] });

// shape names that fit an idea ("speed", "romantic dinner"), best first
export async function findShapes(query: string, limit = 8): Promise<string[]> {
  const related = await relatedTo(query);
  const { hits } = search(SHAPES, query, { related }, limit);
  const names = [...hits.map((e) => e.name), ...(related?.shapes.map(([name]) => name) ?? [])];
  return [...new Set(names)].slice(0, limit);
}
