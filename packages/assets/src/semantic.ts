// server only: the vectors are most of a megabyte
import { CONCEPTS } from "../data/concepts.gen";
import { MORE, MORE_BITS } from "../data/more.gen";
import { BITS, DIMS, SHAPE_NAMES } from "../data/vectors.gen";
import type { Related } from "./types";

export { DIMS };

// the vectors describe "idea: tags", and a query asked in the same form lands closer to them
export const question = (query: string) => `${query.trim().toLowerCase()}:`;

const IDEAS = CONCEPTS.map(([idea]) => idea);
const WIDTH = DIMS / 8;
const bytes = (base64: string) => Uint8Array.from(atob(base64), (c) => c.charCodeAt(0));
const BYTES = bytes(BITS);
const ADDED = MORE.map(([idea]) => idea);
const ADDED_BYTES = bytes(MORE_BITS);
// a vector put together from others lies further from every question than a real one
const COMPOSED = 1.2;

// scores rows of one bit per dimension against a query's embedding, 0 to 1
export function scorer(vector: ArrayLike<number>) {
  // what each byte of a row adds to its dot product, so a row costs 128 lookups
  const sums = new Float32Array(WIDTH * 256);
  for (let at = 0; at < WIDTH; at++)
    for (let byte = 0; byte < 256; byte++)
      for (let bit = 0; bit < 8; bit++)
        sums[at * 256 + byte]! +=
          (byte >> bit) & 1 ? vector[at * 8 + bit]! : -vector[at * 8 + bit]!;
  return (rows: string | Uint8Array, names: readonly string[], n: number, from = 0) => {
    const bits = typeof rows === "string" ? bytes(rows) : rows;
    return names
      .map((name, i): [string, number] => {
        let sum = 0;
        for (let at = 0; at < WIDTH; at++) sum += sums[at * 256 + bits[(from + i) * WIDTH + at]!]!;
        return [name, Math.round((sum / Math.sqrt(DIMS)) * 1000) / 1000];
      })
      .sort((a, b) => b[1] - a[1])
      .slice(0, n);
  };
}

// the ideas and shapes nearest to a query's embedding, best first
export function related(top: ReturnType<typeof scorer>, limit = 100): Related {
  const added = top(ADDED_BYTES, ADDED, 24).map(([idea, n]): [string, number] => [
    idea,
    n * COMPOSED,
  ]);
  const ideas = [...top(BYTES, IDEAS, limit), ...added].sort((a, b) => b[1] - a[1]);
  return { ideas: ideas.slice(0, limit), shapes: top(BYTES, SHAPE_NAMES, 24, IDEAS.length) };
}
