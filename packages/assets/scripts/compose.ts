import { build, search, words } from "@arture/search";
import { CONCEPTS } from "../data/concepts.gen";
import { BITS, DIMS } from "../data/vectors.gen";

const WIDTH = DIMS / 8;
const bits = Buffer.from(BITS, "base64");
const at = new Map(CONCEPTS.map(([idea], i) => [idea, i]));
const ideas = build(
  CONCEPTS.map(([idea, tags]) => ({ id: idea, fields: { idea, tags: tags.split(", ") } })),
  { idea: 8, tags: 3 },
);

type Parts = readonly (readonly [text: string, weight: number])[];

function blend(parts: Parts) {
  const sum = new Float32Array(DIMS);
  for (const [text, weight] of parts)
    for (const word of new Set(words(text)))
      for (const { id, score } of search(ideas, `"${word}"`, { limit: 4 }).hits)
        for (let d = 0; d < DIMS; d++) {
          const on = (bits[at.get(id)! * WIDTH + (d >> 3)]! >> (d & 7)) & 1;
          sum[d]! += (on ? 1 : -1) * weight * score;
        }
  const size = Math.hypot(...sum) || 1;
  return sum.map((v) => v / size);
}

// vectors for things that were never embedded, from the ideas their words name: needs no model.
// what they all share is taken out, so each stands for what sets it apart
export function compose(things: readonly Parts[]): Buffer {
  const all = things.map(blend);
  const mean = Array.from(
    { length: DIMS },
    (_, d) => all.reduce((s, v) => s + v[d]!, 0) / all.length,
  );
  const out = Buffer.alloc(things.length * WIDTH);
  all.forEach((v, i) => {
    v.forEach((x, d) => {
      if (x > mean[d]!) out[i * WIDTH + (d >> 3)]! |= 1 << (d & 7);
    });
  });
  return out;
}
