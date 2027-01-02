import { type Ink, put } from "../pen.ts";
import type { Art } from "../types.ts";
import type { Paint } from "./leaf.ts";

// a drawing on a page of its own size, a little air round it
export function piece(name: string, tags: string, use: Art["use"], paint: Paint, air = 12): Art {
  let [x, y, right, foot] = [Infinity, Infinity, -Infinity, -Infinity];
  for (const { at, to } of paint.flatMap(([, ink]) => ink))
    for (const [px, py] of [at, ...to.map((c) => c[2])]) {
      [x, y] = [Math.min(x, px), Math.min(y, py)];
      [right, foot] = [Math.max(right, px), Math.max(foot, py)];
    }
  const by = { x: air - x, y: air - y };
  const moved = paint.map(([fill, ink]): [string, Ink] => [fill, put(ink, by)]);
  const [w, h] = [Math.ceil(right - x + 2 * air), Math.ceil(foot - y + 2 * air)];
  return { name, tags, use, w, h, paint: moved };
}

export const spot = (name: string, tags: string, paint: Paint) =>
  piece(name, tags, "spot illustration", paint);
export const garland = (name: string, tags: string, paint: Paint) =>
  piece(name, tags, "border or garland", paint);
