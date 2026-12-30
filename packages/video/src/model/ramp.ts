import { z } from "zod";

// how slow and how fast any moment of a clip can be
export const [SLOWEST, FASTEST] = [0.1, 10];
export const PieceSpeed = z.number().min(SLOWEST).max(FASTEST);
export const pieceSpeed = (n: number) => Math.min(FASTEST, Math.max(SLOWEST, n));
const Point = z.object({
  at: z.number().min(0).max(1).describe("part of the clip's length"),
  speed: PieceSpeed,
});
// speeds along a clip, against each other: how fast it is on the whole is still its `speed`
export const Ramp = z
  .array(Point)
  .min(2)
  .max(32)
  .overwrite((l) => {
    const sorted = [...l].sort((a, b) => a.at - b.at);
    const [first, last] = [sorted[0], sorted.at(-1)];
    if (!first || !last) return l;
    return [
      ...(first.at > 0 ? [{ ...first, at: 0 }] : []),
      ...sorted,
      ...(last.at < 1 ? [{ ...last, at: 1 }] : []),
    ];
  });
export type Ramp = z.infer<typeof Ramp>;

// each stretch between two points, with how much of the source has gone by before it
function* stretches(r: Ramp) {
  let gone = 0;
  for (let i = 1; i < r.length; i++) {
    const [a, b] = [r[i - 1]!, r[i]!];
    const long = b.at - a.at;
    const area = (long * (a.speed + b.speed)) / 2;
    yield { a, b, long, gone, area };
    gone += area;
  }
}
// all of it, which is how fast it is on the whole when the speeds are meant as they stand
export const meanOf = (r: Ramp) => [...stretches(r)].reduce((sum, s) => sum + s.area, 0);

export function speedAt(r: Ramp, t: number) {
  const s = [...stretches(r)].find((x) => t <= x.b.at && x.long > 0);
  if (t <= 0 || !s) return (t <= 0 ? r[0]! : r.at(-1)!).speed;
  return s.a.speed + ((s.b.speed - s.a.speed) * (t - s.a.at)) / s.long;
}

// how much of the source has gone by at a part of the clip, both from 0 to 1. past its ends it
// goes on as fast as it was there, which is what a transition shows
export function goneAt(r: Ramp, t: number) {
  const all = meanOf(r);
  if (t <= 0) return (t * r[0]!.speed) / all;
  if (t >= 1) return 1 + ((t - 1) * r.at(-1)!.speed) / all;
  for (const { a, b, long, gone } of stretches(r)) {
    if (t > b.at) continue;
    const by = t - a.at;
    const now = long ? a.speed + ((b.speed - a.speed) * by) / long : a.speed;
    return (gone + (by * (a.speed + now)) / 2) / all;
  }
  return 1;
}
// and the way back
export function whenGone(r: Ramp, part: number) {
  const all = meanOf(r);
  if (part <= 0) return (part * all) / r[0]!.speed;
  if (part >= 1) return 1 + ((part - 1) * all) / r.at(-1)!.speed;
  const want = part * all;
  for (const { a, b, long, gone, area } of stretches(r)) {
    if (want > gone + area || !long) continue;
    const slope = (b.speed - a.speed) / long;
    const left = want - gone;
    // the root of speed * x + slope * x² / 2 = left, written so a level stretch is no special case
    return a.at + (2 * left) / (a.speed + Math.sqrt(a.speed ** 2 + 2 * slope * left));
  }
  return 1;
}

// the speeds between two parts of a clip as a ramp of their own; past its ends they stay level
export function rampWithin(r: Ramp, from: number, to: number): Ramp {
  // a point its neighbours say all about is dropped, or every trim would leave one more
  const bends = (b: Ramp[number], i: number) => {
    const [a, c] = [r[i - 1], r[i + 1]];
    if (!a || !c) return true;
    const off = (b.speed - a.speed) * (c.at - a.at) - (c.speed - a.speed) * (b.at - a.at);
    return Math.abs(off) > 1e-9;
  };
  const inside = r.filter((p, i) => p.at > from && p.at < to && bends(p, i));
  return [from, ...inside.map((p) => p.at), to].map((at) => ({
    at: (at - from) / (to - from),
    speed: speedAt(r, at),
  }));
}
export const rampBack = (r: Ramp): Ramp => r.map((p) => ({ ...p, at: 1 - p.at })).reverse();
