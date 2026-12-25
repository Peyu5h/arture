import { nextFree } from "../model/place";
import { type CaptionClip, endOf } from "../model/schema";
import type { Timeline } from "../model/timeline";
import type { Word } from "./style";
import { middle, moved, shiftWords, shown } from "./words";

// captions belong to what is said on the main track. these say where they are once time there is
// taken out, put in or passes at another speed; lines nothing happens to are handed on as they are
type Lines = readonly CaptionClip[];

export const captionsOf = (tl: Timeline) =>
  tl.store
    .tracks("caption")
    .flatMap((t) => tl.store.clips(t.id).filter((c) => c.type === "caption"));

// a line from one frame of the film to another; its words are in frames of the film. one with no
// time or nothing to say is gone
function line(c: CaptionClip, start: number, end: number, words: readonly Word[]): CaptionClip[] {
  const next = { ...c, start, dur: end - start, words: shiftWords(words, -start) };
  return next.dur > 0 && shown(next).length ? [next] : [];
}
const said = (c: CaptionClip) => shiftWords(c.words, c.start);
const later = (c: CaptionClip, by: number) => ({ ...c, start: c.start + by });
const within = (all: Lines, from: number, to: number) =>
  all.flatMap((c) =>
    endOf(c) <= from || c.start >= to
      ? []
      : line(
          c,
          Math.max(c.start, from),
          Math.min(endOf(c), to),
          said(c).filter((w) => middle(w) >= from && middle(w) < to),
        ),
  );

type Span = readonly [from: number, to: number];
const without = (ranges: readonly Span[]) => (t: number) =>
  ranges.reduce((left, [a, b]) => left - Math.max(0, Math.min(t, b) - a), t);

// the lines once these stretches of the film are gone, with what was said in them. stretches do
// not overlap, and lines keep their ids
export function captionsWithout(all: Lines, ranges: readonly Span[]) {
  const now = without(ranges);
  return all.flatMap((c) => {
    const [start, end] = [now(c.start), now(endOf(c))];
    if (end - start === c.dur) return start === c.start ? c : { ...c, start };
    const gone = (w: Word) => ranges.some(([a, b]) => middle(w) >= a && middle(w) < b);
    const left = said(c).filter((w) => !gone(w));
    return line(c, start, end, moved(left, now));
  });
}

// a line across the cut waits with its later words; if that is longer than `most` it becomes two
export function openUp(all: Lines, at: number, by: number, most: number, newId: () => string) {
  return all.flatMap((c) => {
    if (endOf(c) <= at) return c;
    if (c.start >= at) return later(c, by);
    const words = said(c);
    const after = shiftWords(
      words.filter((w) => middle(w) >= at),
      by,
    );
    const [a] = line(
      c,
      c.start,
      at,
      words.filter((w) => middle(w) < at),
    );
    const [b] = line(c, at + by, endOf(c) + by, after);
    if (!a || !b) return a ?? b ?? [];
    if (by > most)
      return [
        { ...a, fadeOut: 0 },
        { ...b, id: newId(), fadeIn: 0 },
      ];
    return { ...c, dur: c.dur + by, words: [...a.words, ...shiftWords(after, -c.start)] };
  });
}

// the footage between two frames now takes `dur`
export function sped(all: Lines, from: number, to: number, dur: number) {
  const by = dur - (to - from);
  const now = (t: number) => {
    if (t <= from) return t;
    return t < to ? from + ((t - from) * dur) / (to - from) : t + by;
  };
  let free = 0;
  return all.flatMap((c) => {
    if (endOf(c) <= from) return c;
    if (c.start >= to) return later(c, by);
    const start = Math.max(free, Math.round(now(c.start)));
    free = Math.max(start, Math.round(now(endOf(c))));
    return line(c, start, free, moved(said(c), now));
  });
}

// an empty stretch closes. nothing was said there, so no words go: a line that begins before it
// stays with the clip before, one that begins in it comes along with the clip after, and where
// two of them then meet each gives way
export function closeUp(all: Lines, from: number, to: number) {
  const now = without([[from, to]]);
  const kept = all
    .filter((c) => c.start < from)
    .flatMap((c) => (endOf(c) > to ? line(c, c.start, now(endOf(c)), moved(said(c), now)) : [c]));
  const coming = all.filter((c) => c.start >= from).map((c) => later(c, from - to));
  const last = kept.at(-1);
  const meet = !!last && !!coming[0] && endOf(last) > coming[0].start;
  const held = (c: CaptionClip, a: number, b: number) =>
    c.start >= a && endOf(c) <= b
      ? [c]
      : line(c, Math.max(c.start, a), Math.min(endOf(c), b), said(c));
  return [
    ...kept.flatMap((c) => held(c, 0, meet ? from : endOf(c))),
    ...coming.flatMap((c) => held(c, meet ? from : 0, endOf(c))),
  ];
}

// a clip leaves its place, if it had one here, for another that `by` frames were opened for
export function carried(
  all: Lines,
  from: { start: number; dur: number } | null,
  at: number,
  by: number,
  most: number,
  newId: () => string,
) {
  const taken = from ? within(all, from.start, endOf(from)) : [];
  const rest = from ? captionsWithout(all, [[from.start, endOf(from)]]) : all;
  const out = openUp(rest, at, by, taken.length ? 0 : most, newId);
  const ids = new Set(out.map((c) => c.id));
  for (const c of taken) {
    const id = ids.has(c.id) ? newId() : c.id;
    const start = nextFree(out, at + c.start - from!.start, c.dur);
    out.push({ ...c, id, start });
    out.sort((a, b) => a.start - b.start);
  }
  return out;
}

export function follow(tl: Timeline, change: (all: Lines) => Lines) {
  const was = new Map(captionsOf(tl).map((c) => [c.id, c]));
  if (!was.size) return;
  const now = change([...was.values()]);
  const left = new Set(now.map((c) => c.id));
  for (const id of was.keys()) if (!left.has(id)) tl.remove(id);
  for (const c of now) {
    const old = was.get(c.id);
    if (!old) tl.write(c);
    // only what changed, so a line that moved does not write its words again
    else if (old !== c)
      tl.patch(
        c.id,
        Object.fromEntries(Object.entries(c).filter(([k, v]) => v !== old[k as keyof typeof old])),
      );
  }
}
