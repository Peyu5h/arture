import { type ClipOf, endOf } from "./schema";
import { sourceAt, timelineAt } from "./source";

// the beats heard in a clip, as frames of the timeline
export function beatsIn(c: ClipOf<"audio">): number[] {
  if (!c.beats?.length) return [];
  const last = sourceAt(c, endOf(c));
  return c.beats.flatMap((b) => (b >= c.in && b < last ? [Math.round(timelineAt(c, b))] : []));
}
