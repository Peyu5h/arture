import type { Asset } from "./schema";

type Take = {
  in: number;
  start: number;
  speed?: number | undefined;
  // one picture held for as long as it likes
  still?: boolean | undefined;
};

export function sourceFrames(asset: Asset, fps: number) {
  // the epsilon keeps 3.0000001 s and 2.9999999 s at the same length
  return asset.kind === "image" ? 0 : Math.max(1, Math.floor(asset.seconds * fps + 1e-3));
}

// how long a clip can be, from its first frame to the end of the source
export const framesFrom = (source: number, c: Omit<Take, "start">) =>
  c.still ? Number.POSITIVE_INFINITY : Math.floor((source - c.in) / (c.speed ?? 1) + 1e-6);

// the one place that says which frame of a source plays at a frame of the timeline
export const sourceAt = (c: Take, frame: number) =>
  c.still ? c.in : c.in + (frame - c.start) * (c.speed ?? 1);
// and the way back
export const timelineAt = (c: Take, source: number) =>
  c.still ? Number.NEGATIVE_INFINITY : c.start + (source - c.in) / (c.speed ?? 1);
