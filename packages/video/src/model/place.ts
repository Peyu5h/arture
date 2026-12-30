import type { Word } from "../captions/style";
import { shiftWords } from "../captions/words";
import { shiftKeys } from "./keys";
import { type Clip, type Cut, endOf, type TrackKind } from "./schema";
import { framesFrom, timelineAt, within } from "./source";

type Span = { id: string; start: number; dur: number };

// clips on a track are sorted by start and never overlap, which keeps these simple
export function isFree(clips: readonly Span[], start: number, dur: number, skip?: Set<string>) {
  return clips.every((c) => skip?.has(c.id) || endOf(c) <= start || c.start >= start + dur);
}

function* gaps(clips: readonly Span[], skip?: Set<string>) {
  let from = 0;
  for (const c of clips) {
    if (skip?.has(c.id)) continue;
    if (c.start > from) yield { from, to: c.start };
    from = Math.max(from, endOf(c));
  }
  yield { from, to: Number.POSITIVE_INFINITY };
}

// the first place at or after `start` where `dur` frames fit
export function nextFree(
  clips: readonly Span[],
  start: number,
  dur: number,
  skip?: Set<string>,
): number {
  for (const g of gaps(clips, skip)) {
    const at = Math.max(g.from, start);
    if (at + dur <= g.to) return at;
  }
  return start;
}

// the closest place to `start`, either side, where `dur` frames fit
export function nearestFree(
  clips: readonly Span[],
  start: number,
  dur: number,
  skip?: Set<string>,
): number {
  let best = nextFree(clips, start, dur, skip);
  for (const g of gaps(clips, skip)) {
    if (g.to - g.from < dur) continue;
    const at = Math.min(Math.max(g.from, start), g.to - dur);
    if (Math.abs(at - start) < Math.abs(best - start)) best = at;
  }
  return best;
}

// the cut nearest to `at`, where an inserted clip would go
export function nearestCut(clips: readonly Span[], at: number, skip?: Set<string>) {
  let best = 0;
  for (const c of clips) {
    if (skip?.has(c.id)) continue;
    for (const edge of [c.start, endOf(c)])
      if (Math.abs(edge - at) < Math.abs(best - at)) best = edge;
  }
  return best;
}

type Within = ReturnType<typeof within>;
const ramped = (c: Clip) => "ramp" in c && !!c.ramp;
// frames from its start to the end of the source
const roomIn = (c: Extract<Clip, { in: number }>, source: number) =>
  ramped(c) ? Math.floor(timelineAt(c, source) - c.start + 1e-6) : framesFrom(source, c);

// where a clip ends up when one edge is moved, held by its source and its neighbours
export function trimmed(
  clip: Clip,
  edge: "start" | "end",
  to: number,
  siblings: readonly Clip[],
  // frames in the source; Infinity for words and pictures
  source: number,
  ripple = false,
): { start: number; dur: number; keys?: Clip["keys"]; words?: Word[] } & Partial<Within> {
  const take = "in" in clip ? clip : null;
  const end = endOf(clip);
  if (edge === "end") {
    const next = siblings.find((c) => c.start >= end && c.id !== clip.id);
    const room = ripple || !next ? Number.POSITIVE_INFINITY : next.start;
    const at = Math.max(
      clip.start + 1,
      Math.min(to, room, clip.start + (take ? roomIn(take, source) : source)),
    );
    return {
      ...{ start: clip.start, dur: at - clip.start },
      ...(take && ramped(take) && within(take, clip.start, at)),
    };
  }
  const before = siblings.filter((c) => endOf(c) <= clip.start && c.id !== clip.id).at(-1);
  const floor = take ? Math.ceil(timelineAt(take, 0) - 1e-6) : Number.NEGATIVE_INFINITY;
  // a ripple makes its own room by pushing the rest along
  const room = ripple ? Number.NEGATIVE_INFINITY : before ? endOf(before) : 0;
  const at = Math.min(end - 1, Math.max(to, floor, room));
  const by = at - clip.start;
  return {
    // a ripple closes up to where the clip began
    start: ripple ? clip.start : at,
    dur: clip.dur - by,
    ...(take && within(take, at, end)),
    // keys stay with the picture they were set on
    ...(clip.keys && { keys: shiftKeys(clip.keys, -by) }),
    ...(clip.type === "caption" && by && { words: shiftWords(clip.words, -by) }),
  };
}

// the id of a track that will only exist once a drag ends
export const NEW_TRACK = "new";

// a cut as it would be with some clips changed, for showing a gesture before it is written
export function patched(
  cut: Cut,
  changes: ReadonlyMap<string, Partial<Clip>>,
  newTrack?: TrackKind,
): Cut {
  if (!changes.size && !newTrack) return cut;
  const moved: Clip[] = [];
  const fresh: Cut["tracks"] = newTrack
    ? [
        {
          id: NEW_TRACK,
          type: "track",
          kind: newTrack,
          index: "",
          muted: false,
          hidden: false,
          clips: [],
        },
      ]
    : [];
  const tracks = [...cut.tracks, ...fresh].map((t) => {
    const clips = t.clips.filter((c) => {
      const p = changes.get(c.id);
      if (p) moved.push({ ...c, ...p } as Clip);
      return !p;
    });
    return clips.length === t.clips.length ? t : { ...t, clips };
  });
  return {
    ...cut,
    tracks: tracks.map((t) => {
      const here = moved.filter((c) => c.trackId === t.id);
      return here.length
        ? { ...t, clips: [...t.clips, ...here].sort((a, b) => a.start - b.start) }
        : t;
    }),
  };
}

export function clipAt(clips: readonly Clip[], frame: number) {
  return clips.find((c) => c.start <= frame && frame < endOf(c));
}

// moves a set of edges by the smallest amount that lands one of them on a point
export function snap(edges: readonly number[], points: Iterable<number>, tolerance: number) {
  let best: { by: number; at: number } | null = null;
  for (const at of points)
    for (const e of edges) {
      const by = at - e;
      if (Math.abs(by) <= tolerance && (!best || Math.abs(by) < Math.abs(best.by)))
        best = { by, at };
    }
  return best;
}
