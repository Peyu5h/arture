import { goneAt, type Ramp, rampWithin, whenGone } from "./ramp";
import type { Asset } from "./schema";

type Take = {
  in: number;
  start: number;
  speed?: number | undefined;
  // one picture held for as long as it likes
  still?: boolean | undefined;
  // a speed that changes along the way, which only means something over a length
  dur?: number | undefined;
  ramp?: Ramp | undefined;
};

export function sourceFrames(asset: Asset, fps: number) {
  // the epsilon keeps 3.0000001 s and 2.9999999 s at the same length
  return asset.kind === "image" ? 0 : Math.max(1, Math.floor(asset.seconds * fps + 1e-3));
}

// how long a clip can be, from its first frame to the end of the source
export const framesFrom = (source: number, c: Omit<Take, "start">) =>
  c.still ? Number.POSITIVE_INFINITY : Math.floor((source - c.in) / (c.speed ?? 1) + 1e-6);

// the one place that says which frame of a source plays at a frame of the timeline
export function sourceAt(c: Take, frame: number) {
  if (c.still) return c.in;
  const speed = c.speed ?? 1;
  if (!c.ramp || !c.dur) return c.in + (frame - c.start) * speed;
  return c.in + c.dur * speed * goneAt(c.ramp, (frame - c.start) / c.dur);
}
// and the way back
export function timelineAt(c: Take, source: number) {
  if (c.still) return Number.NEGATIVE_INFINITY;
  const speed = c.speed ?? 1;
  if (!c.ramp || !c.dur) return c.start + (source - c.in) / speed;
  return c.start + c.dur * whenGone(c.ramp, (source - c.in) / (c.dur * speed));
}

// what a clip has to be to show the same pictures over only a part of its length
export function within(c: Take, start: number, end: number) {
  const from = Math.max(0, sourceAt(c, start));
  if (!c.ramp || !c.dur || c.still) return { in: from };
  const part = (f: number) => (f - c.start) / c.dur!;
  return {
    in: from,
    speed: Math.min(10, Math.max(0.1, (sourceAt(c, end) - from) / (end - start))),
    ramp: rampWithin(c.ramp, part(start), part(end)),
  };
}
