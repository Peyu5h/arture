import type { Clip } from "./schema";

const clamp = (t: number) => Math.max(0, Math.min(1, t));

// how far a clip has faded in, or is from being gone, 0 to 1; `at` counts from its start
export function fadeAt(c: Pick<Clip, "dur" | "fadeIn" | "fadeOut">, at: number) {
  // a clip trimmed shorter than its fades keeps the first and squeezes the second
  const up = Math.min(c.fadeIn, c.dur);
  const down = Math.min(c.fadeOut, c.dur - up);
  return Math.min(up ? clamp(at / up) : 1, down ? clamp((c.dur - at) / down) : 1);
}
