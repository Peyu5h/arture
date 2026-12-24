import { type Clip, endOf } from "./schema";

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
