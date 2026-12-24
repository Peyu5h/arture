// server only: the vectors are most of a megabyte
import { CONCEPTS } from "../data/concepts.gen";
import { BITS, DIMS, SHAPE_NAMES } from "../data/vectors.gen";
import type { Related } from "./types";

export { DIMS };

// the vectors describe "idea: tags", and a query asked in the same form lands closer to them
export const question = (query: string) => `${query.trim().toLowerCase()}:`;

const IDEAS = CONCEPTS.map(([idea]) => idea);
const WIDTH = DIMS / 8;
const bits = Uint8Array.from(atob(BITS), (c) => c.charCodeAt(0));

// the ideas and shapes nearest to a query's embedding, best first
export function related(vector: ArrayLike<number>, limit = 100): Related {
  // what each byte of a row adds to its dot product, so a row costs 128 lookups
  const sums = new Float32Array(WIDTH * 256);
  for (let at = 0; at < WIDTH; at++)
    for (let byte = 0; byte < 256; byte++)
      for (let bit = 0; bit < 8; bit++)
        sums[at * 256 + byte]! +=
          (byte >> bit) & 1 ? vector[at * 8 + bit]! : -vector[at * 8 + bit]!;
  const score = (row: number) => {
    let sum = 0;
    for (let at = 0; at < WIDTH; at++) sum += sums[at * 256 + bits[row * WIDTH + at]!]!;
    return Math.round((sum / Math.sqrt(DIMS)) * 1000) / 1000;
  };
  const top = (names: string[], from: number, n: number) =>
    names
      .map((name, i): [string, number] => [name, score(from + i)])
      .sort((a, b) => b[1] - a[1])
      .slice(0, n);
  return { ideas: top(IDEAS, 0, limit), shapes: top(SHAPE_NAMES, IDEAS.length, 24) };
}
