import { captionsWithout, carried, follow, openUp, sped } from "../captions/follow";
import { PAUSE } from "../captions/lines";
import { shiftWords, stretchWords } from "../captions/words";
import { keysWithin, stretchKeys } from "./keys";
import type { TimelineOp } from "./ops";
import { isFree, trimmed } from "./place";
import {
  type Clip,
  type ClipType,
  endOf,
  isVisual,
  kindOf,
  type Track,
  type TrackKind,
} from "./schema";
import { framesFrom, sourceFrames, within } from "./source";
import type { Timeline } from "./timeline";
import { type Pairs, pairs } from "./transition";

export type Step = { ok: true } | { ok: false; error: string };
export const fail = (error: string) => ({ ok: false as const, error });
export const OK: Step = { ok: true };

export const used = (tl: Timeline) =>
  tl.store.tracks().flatMap((t) => (tl.store.clips(t.id).length ? [t.id] : []));

// a track this batch emptied goes away, unless it is the last of its kind to put things on
export function prune(tl: Timeline, filled: Set<string>) {
  for (const id of filled) {
    const t = tl.store.track(id);
    if (!t || tl.store.clips(id).length) continue;
    if (t.kind === "caption" || tl.store.tracks(t.kind).length > 1) tl.remove(id);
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

// video and pictures go to the back track; the rest take the first free layer, if any
export function usualTrack(tl: Timeline, type: ClipType, start: number, dur: number) {
  const tracks = tl.store.tracks(kindOf(type));
  if (type === "video" || type === "image") return tracks[0];
  return (type === "audio" ? tracks : tracks.slice(1)).find((t) =>
    isFree(tl.store.clips(t.id), start, dur),
  );
}

export function newTrack(tl: Timeline, id: string, kind: TrackKind, index: string) {
  tl.write({ id, type: "track", kind, index, muted: false, hidden: false });
  return id;
}

// checks a clip fits where it is going among the others there; `by` is how far an insert pushes
// the later ones along
export function room(
  clip: Clip,
  track: Track,
  others: readonly Clip[],
  insert = false,
): { ok: true; by: number } | { ok: false; error: string } {
  if (track.kind !== kindOf(clip.type))
    return fail(`${clip.type} clips cannot go on the ${track.kind} track ${track.id}`);
  if (insert) {
    if (others.some((c) => c.start < clip.start && endOf(c) > clip.start))
      return fail(`frame ${clip.start} is inside a clip; insert at a cut or split it first`);
    const next = others.find((c) => c.start >= clip.start);
    return { ok: true, by: next ? Math.max(0, endOf(clip) - next.start) : 0 };
  }
  const hit = others.find((c) => c.start < endOf(clip) && endOf(c) > clip.start);
  return hit
    ? fail(`frames ${clip.start} to ${endOf(clip)} overlap clip ${hit.id} on track ${track.id}`)
    : { ok: true, by: 0 };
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

// what is said is on the back track, so only time that changes there takes the captions along
export function lead(tl: Timeline, trackId: string, change: Parameters<typeof follow>[1]) {
  if (tl.store.tracks("visual")[0]?.id === trackId) follow(tl, change);
}
// the longest a line may wait at a cut before it is two lines
const waits = (tl: Timeline) => PAUSE * tl.store.project.fps;

// puts a clip among those of a track, taking it from its place there if it had one
export function insertAt(
  tl: Timeline,
  others: readonly Clip[],
  o: { trackId: string; from: Clip | null; at: number; by: number },
) {
  // `others` are where they are once the clip has left
  for (const c of others) tl.patch(c.id, { start: c.start >= o.at ? c.start + o.by : c.start });
  lead(tl, o.trackId, (all) => carried(all, o.from, o.at, o.by, waits(tl), tl.newId));
}

// a clip as it is with nothing before it
export const first = (c: Clip): Clip => (isVisual(c) ? { ...c, transition: undefined } : c);

export function split(tl: Timeline, clip: Clip, at: number, id: string, joined: Pairs): Step {
  if (at <= clip.start || at >= endOf(clip))
    return fail(`frame ${at} is not inside ${clip.id} (${clip.start} to ${endOf(clip)})`);
  const left = at - clip.start;
  tl.patch(clip.id, {
    dur: left,
    fadeOut: 0,
    exit: null,
    ...keysWithin(clip, 0, left),
    ...("in" in clip && within(clip, clip.start, at)),
  });
  tl.write({
    ...first(clip),
    fadeIn: 0,
    enter: undefined,
    ...keysWithin(clip, left, clip.dur - left),
    id,
    start: at,
    dur: clip.dur - left,
    ...(clip.type === "caption" && { words: shiftWords(clip.words, -left) }),
    ...("in" in clip && within(clip, at, endOf(clip))),
  } as Clip);
  // what followed the whole clip now follows its second half
  for (const [next, before] of joined) if (before === clip.id) joined.set(next, id);
  return OK;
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
  const by = next.dur - clip.dur;
  if (!op.ripple || !by) return OK;
  shift(tl, siblings, endOf(clip), by, clip.id);
  const at = op.edge === "start" ? clip.start : endOf(clip) + Math.min(0, by);
  lead(tl, clip.trackId, (all) =>
    by < 0 ? captionsWithout(all, [[at, at - by]]) : openUp(all, at, by, waits(tl), tl.newId),
  );
  return OK;
}

// the same part of the source, shown faster or slower from the same start
export function respeed(
  tl: Timeline,
  clip: Clip,
  siblings: readonly Clip[],
  speed: number,
  ripple = false,
): Step {
  if (!("speed" in clip) || ("still" in clip && clip.still))
    return fail(`only video, sound and captions have a speed, and ${clip.id} is none of them`);
  const asset = "asset" in clip ? tl.store.asset(clip.asset) : undefined;
  const source = asset ? sourceFrames(asset, tl.store.project.fps) : Number.POSITIVE_INFINITY;
  const next = siblings.find((c) => c.start >= endOf(clip));
  const room = ripple || !next ? Number.POSITIVE_INFINITY : next.start - clip.start;
  const by = clip.speed / speed;
  const at = "in" in clip ? clip.in : 0;
  const most = framesFrom(source, { in: at, speed });
  const dur = Math.max(1, Math.min(Math.round(clip.dur * by), most, room));
  // the last few frames of a source can be fewer than one frame at a high speed uses
  const from = Math.max(0, Math.min(at, source - dur * speed));
  if (clip.type === "caption")
    tl.patch(clip.id, { speed, dur, words: stretchWords(clip.words, by) });
  else tl.patch(clip.id, { speed, dur, in: from, keys: stretchKeys(clip.keys, by) });
  if (!ripple) return OK;
  shift(tl, siblings, endOf(clip), dur - clip.dur, clip.id);
  lead(tl, clip.trackId, (all) => sped(all, clip.start, endOf(clip), dur));
  return OK;
}
