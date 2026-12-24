import type { TimelineOp } from "./ops";
import { isFree, trimmed } from "./place";
import { type Clip, type ClipType, endOf, kindOf, type Track, type TrackKind } from "./schema";
import { sourceFrames } from "./source";
import type { Timeline } from "./timeline";
import { type Pairs, pairs } from "./transition";

export type Step = { ok: true } | { ok: false; error: string };
export const fail = (error: string): Step => ({ ok: false, error });
export const OK: Step = { ok: true };

export const used = (tl: Timeline) =>
  tl.store.tracks().flatMap((t) => (tl.store.clips(t.id).length ? [t.id] : []));

// a track this batch emptied goes away, unless it is the last of its kind
export function prune(tl: Timeline, filled: Set<string>) {
  for (const id of filled) {
    const t = tl.store.track(id);
    if (t && !tl.store.clips(id).length && tl.store.tracks(t.kind).length > 1) tl.remove(id);
  }
}

export function joins(tl: Timeline) {
  const out: Pairs = new Map();
  for (const t of tl.store.tracks("visual")) pairs(tl.store.clips(t.id), out);
  return out;
}

// a transition belongs to two clips, so it goes when they no longer touch each other
export function part(tl: Timeline, joined: Pairs) {
  const now = joins(tl);
  for (const c of [...tl.store.allClips()]) {
    if (!("transition" in c) || !c.transition) continue;
    const before = now.get(c.id);
    if (!before || (joined.get(c.id) ?? before) !== before) tl.patch(c.id, { transition: null });
  }
}

// video and pictures go to the back track; words and sound take the first free layer, if any
export function usualTrack(tl: Timeline, type: ClipType, start: number, dur: number) {
  const tracks = tl.store.tracks(kindOf(type));
  if (type === "video" || type === "image") return tracks[0];
  return (type === "text" ? tracks.slice(1) : tracks).find((t) =>
    isFree(tl.store.clips(t.id), start, dur),
  );
}

export function newTrack(tl: Timeline, id: string, kind: TrackKind, index: string) {
  tl.write({ id, type: "track", kind, index, muted: false, hidden: false });
  return id;
}

// checks a clip fits where it is going, making room first when inserting
export function settle(tl: Timeline, clip: Clip, track: Track, insert = false): Step {
  if (track.kind !== kindOf(clip.type))
    return fail(`${clip.type} clips cannot go on the ${track.kind} track ${track.id}`);
  const others = tl.store.clips(track.id).filter((c) => c.id !== clip.id);
  if (insert) {
    if (others.some((c) => c.start < clip.start && endOf(c) > clip.start))
      return fail(`frame ${clip.start} is inside a clip; insert at a cut or split it first`);
    const next = others.find((c) => c.start >= clip.start);
    if (next) shift(tl, others, clip.start, Math.max(0, endOf(clip) - next.start));
    return OK;
  }
  const hit = others.find((c) => c.start < endOf(clip) && endOf(c) > clip.start);
  return hit
    ? fail(`frames ${clip.start} to ${endOf(clip)} overlap clip ${hit.id} on track ${track.id}`)
    : OK;
}

export function shift(
  tl: Timeline,
  clips: readonly Clip[],
  from: number,
  by: number,
  skip?: string,
) {
  if (!by) return;
  for (const c of clips)
    if (c.start >= from && c.id !== skip) tl.patch(c.id, { start: Math.max(0, c.start + by) });
}

export function trim(
  tl: Timeline,
  clip: Clip,
  siblings: readonly Clip[],
  op: Extract<TimelineOp, { op: "trim" }>,
): Step {
  const asset = "in" in clip ? tl.store.asset(clip.asset) : undefined;
  const source = asset ? sourceFrames(asset, tl.store.project.fps) : Number.POSITIVE_INFINITY;
  const next = trimmed(clip, op.edge, op.to, siblings, source, op.ripple);
  tl.patch(clip.id, next);
  if (op.ripple) shift(tl, siblings, endOf(clip), next.dur - clip.dur, clip.id);
  return OK;
}
