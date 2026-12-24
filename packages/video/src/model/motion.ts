import type { Clip, ClipOf } from "./schema";

const clamp = (t: number) => Math.max(0, Math.min(1, t));

// how far something is into its first `up` frames and how far from done with its last `down`; when
// there is no room for both, the first keeps its length and the second is squeezed
function ends(dur: number, up: number, down: number, at: number) {
  const first = Math.min(up, dur);
  const last = Math.min(down, dur - first);
  return [first ? clamp(at / first) : 1, last ? clamp((dur - at) / last) : 1] as const;
}

// how much of a clip its fades leave, 0 to 1; `at` counts from its start
export const fadeAt = (c: Pick<Clip, "dur" | "fadeIn" | "fadeOut">, at: number) =>
  Math.min(...ends(c.dur, c.fadeIn, c.fadeOut, at));

// the entrance or exit a text is in the middle of; `p` is 0 when it is not there and 1 when it is
export function textMotionAt(c: Pick<ClipOf<"text">, "dur" | "enter" | "exit">, at: number) {
  const [here, left] = ends(c.dur, c.enter?.dur ?? 0, c.exit?.dur ?? 0, at);
  if (c.enter && here < 1) return { type: c.enter.type, p: here, leaving: false };
  if (c.exit && left < 1) return { type: c.exit.type, p: left, leaving: true };
  return null;
}
