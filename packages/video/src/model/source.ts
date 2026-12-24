import type { Asset } from "./schema";

type Take = { in: number; start: number; speed?: number };

export function sourceFrames(asset: Asset, fps: number) {
  // the epsilon keeps 3.0000001 s and 2.9999999 s at the same length
  return asset.kind === "image" ? 0 : Math.max(1, Math.floor(asset.seconds * fps + 1e-3));
}

// the one place that says which frame of a source plays at a frame of the timeline
export const sourceAt = (c: Take, frame: number) => c.in + (frame - c.start) * (c.speed ?? 1);
// and the way back
export const timelineAt = (c: Take, source: number) => c.start + (source - c.in) / (c.speed ?? 1);
