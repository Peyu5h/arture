import {
  beatsIn,
  type Clip,
  type ClipOf,
  endOf,
  framesFrom,
  type TimelineOpInput as Op,
  sourceFrames,
  type Timeline,
} from "@arture/video";
import { beatsOf } from "@arture/video/beats";
import type { Host } from "./host";
import { levelsOf } from "./sound";

type Music = ClipOf<"audio">;
// a shot shorter than this is a flash
const SHORTEST = 0.3;

// where the beats of some music are, as frames of its file; null while it is not measured
export function measured(c: Music, fps: number, host: Host): number[] | null {
  const levels = levelsOf(c, fps, host);
  const at = (s: number) => Math.round((c.in + s * fps) * 10) / 10;
  return levels && beatsOf(levels).map(at);
}

// the music the beats are taken from: one they were found in before, else the longest
function beats(tl: Timeline, host: Host): number[] {
  const { fps } = tl.store.project;
  const all = tl.store.tracks("audio").flatMap((t) => (t.muted ? [] : tl.store.clips(t.id)));
  const music = all.filter((c): c is Music => c.type === "audio");
  const known = music.filter((c) => c.beats?.length);
  if (known.length) return known.flatMap(beatsIn).sort((a, b) => a - b);
  for (const c of music.toSorted((a, b) => b.dur - a.dur)) {
    const found = measured(c, fps, host);
    if (found?.length) return beatsIn({ ...c, beats: found });
  }
  return [];
}

type Place = { start: number; dur: number };
// every shot ends on the beat nearest to where it ended, and the next one begins there
function placed(tl: Timeline, shots: readonly Clip[], on: readonly number[]): Place[] {
  const { fps } = tl.store.project;
  const least = Math.ceil(SHORTEST * fps);
  let at = shots[0]?.start ?? 0;
  return shots.map((c, i) => {
    const asset = "in" in c ? tl.store.asset(c.asset) : undefined;
    const most = asset && "in" in c ? framesFrom(sourceFrames(asset, fps), c) : Infinity;
    const wanted = at + c.dur;
    const fits = on.filter((b) => b - at >= least && b - at <= most);
    const end = fits.reduce((a, b) => (Math.abs(b - wanted) < Math.abs(a - wanted) ? b : a), -1);
    const dur = end < 0 || wanted > on.at(-1)! + least ? c.dur : end - at;
    const start = at;
    at += dur + Math.max(0, (shots[i + 1]?.start ?? 0) - endOf(c));
    return { start, dur };
  });
}

// makes the cuts of the main track fall on the beats of the music. words and pictures over it go
// along with the shot they are on; sound stays
export function writeOnBeat(tl: Timeline, every: number, host: Host): Op[] | string {
  const { store } = tl;
  const on = beats(tl, host).filter((_, i) => i % every === 0);
  if (on.length < 2) return "no beat was found in the music";
  const shots = store.clips(store.tracks("visual")[0]?.id ?? "");
  if (shots.length < 2) return "there are no cuts on the first track";
  const next = placed(tl, shots, on);
  const now = (t: number) => {
    const i = shots.findLastIndex((c) => c.start <= t);
    const [was, to] = [shots[i], next[i]];
    if (!was || !to) return t;
    const into = Math.min(1, (t - was.start) / was.dur) * to.dur;
    return Math.round(to.start + into + Math.max(0, t - endOf(was)));
  };
  const ops: Op[] = [];
  const away = 2 * Math.max(store.end, next.at(-1)!.start + next.at(-1)!.dur);
  for (const track of store.tracks()) {
    if (track.kind === "audio" || track.locked) continue;
    const clips = store.clips(track.id);
    const places = clips.map((c, i) => {
      if (clips === shots || track.id === shots[0]?.trackId) return next[i]!;
      const start = now(c.start);
      return { start, dur: Math.max(1, now(endOf(c)) - start) };
    });
    if (clips.every((c, i) => c.start === places[i]!.start && c.dur === places[i]!.dur)) continue;
    // all of them step aside first, so each finds its new place free
    for (const c of clips.toReversed()) ops.push({ op: "move", id: c.id, start: c.start + away });
    for (const [i, c] of clips.entries()) {
      const { start, dur } = places[i]!;
      ops.push({ op: "move", id: c.id, start });
      if (dur !== c.dur) ops.push({ op: "trim", id: c.id, edge: "end", to: start + dur });
    }
  }
  return ops;
}
