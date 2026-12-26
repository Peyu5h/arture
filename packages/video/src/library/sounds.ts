import type { TimelineOpInput } from "../model/ops";
import { isFree } from "../model/place";
import { type Asset, type ClipOf, endOf, type Key } from "../model/schema";
import { sourceFrames } from "../model/source";
import type { Timeline } from "../model/timeline";
import { FILES } from "./sounds.gen";

export const MUSIC_GROUPS = ["Calm", "Bright", "Strong"] as const;
export const EFFECT_GROUPS = ["Movement", "Hits", "Small sounds"] as const;
type SoundGroup = (typeof MUSIC_GROUPS)[number] | (typeof EFFECT_GROUPS)[number];
export interface Sound {
  id: string;
  name: string;
  group: SoundGroup;
  about: string;
  seconds: number;
  bytes: number;
  // how loud it is from beginning to end, 0 to 9
  bars: string;
}

const SAID: Record<(typeof FILES)[number]["id"], [name: string, group: SoundGroup, about: string]> =
  {
    morning: ["Morning", "Calm", "Slow upright piano over soft strings, for quiet or warm stories"],
    focus: ["Focus", "Calm", "A still, wide pad with a few harp notes, for thinking and wellness"],
    coffee: ["Coffee", "Calm", "Easy electric piano and a lazy beat, for talking over"],
    waltz: ["Waltz", "Calm", "Harp and flute in three, for gentle or old-time pictures"],
    sunny: ["Sunny", "Bright", "Plucked strings, marimba and claps, for food, family and tips"],
    forward: ["Forward", "Bright", "A light, steady beat with piano, for products and how-tos"],
    tiptoe: ["Tiptoe", "Bright", "Sneaky marimba and bass, for jokes and curious moments"],
    drive: ["Drive", "Strong", "A night-time synth beat with a slow tune, for travel and tech"],
    dark: ["Late", "Strong", "A straight club beat with short chords, for fashion and events"],
    moment: ["Moment", "Strong", "Fast strings, horns and drums that build, for big reveals"],
    horizon: [
      "Horizon",
      "Strong",
      "Slow, wide strings without a beat, for openings and landscapes",
    ],
    whoosh: ["Whoosh", "Movement", "Air rushing past, for a transition or words flying in"],
    swipe: ["Swipe", "Movement", "A short, light brush of air, for fast cuts"],
    "fly-by": ["Fly by", "Movement", "A deep pass from left to right, for big things moving"],
    riser: ["Riser", "Movement", "Climbs for two seconds, to end right on a reveal"],
    swell: ["Cymbal swell", "Movement", "A cymbal that grows and fades, into a new scene"],
    hit: ["Big hit", "Hits", "A deep drum with a long tail, for a title or a reveal"],
    drop: ["Drop", "Hits", "Bass falling away, when something is taken off"],
    clap: ["Clap", "Hits", "One clap, to mark a beat"],
    scratch: ["Scratch", "Hits", "A record pulled back, for a sudden stop or a joke"],
    click: ["Click", "Small sounds", "A mouse or a switch, for a button being pressed"],
    pop: ["Pop", "Small sounds", "A soft bubble, for stickers and words popping in"],
    ding: ["Ding", "Small sounds", "One clear bell, for a tip or a message"],
    success: ["Success", "Small sounds", "Four rising bells, when something is done"],
    sparkle: ["Sparkle", "Small sounds", "A run of tiny bells, for clean, new or magic"],
    wrong: ["Wrong", "Small sounds", "A short buzzer, for a mistake or a no"],
    camera: ["Camera", "Small sounds", "A shutter, for a photo or a freeze"],
    keyboard: ["Keyboard", "Small sounds", "Two seconds of typing, under text being written"],
  };

export const SOUNDS: readonly Sound[] = FILES.map((f) => {
  const [name, group, about] = SAID[f.id];
  return { ...f, name, group, about };
});
export const isMusic = (s: Sound) => (MUSIC_GROUPS as readonly string[]).includes(s.group);

// files that come with the editor are known by where they are, and need not be stored
export const BUILT_IN = "arture:";
export const soundAsset = (s: Sound): Asset => ({
  id: `${BUILT_IN}sounds/${s.id}.ogg`,
  type: "asset",
  kind: "audio",
  name: s.name,
  mime: "audio/ogg",
  bytes: s.bytes,
  seconds: s.seconds,
  w: 0,
  h: 0,
  sound: true,
  addedAt: 0,
});

type AudioClip = ClipOf<"audio">;
const END_FADE = 1.5;

// the same source again and again from `start` up to `until`, softly out at the end
function* repeats(source: number, from: number, start: number, until: number, fps: number) {
  for (let at = start, first = from; at < until; first = 0) {
    const dur = Math.min(source - first, until - at);
    const last = at + dur >= until;
    const fadeOut = last ? Math.min(dur, Math.round(END_FADE * fps)) : 0;
    yield { start: at, dur, props: { in: first, fadeOut } };
    at += dur;
  }
}

const freeAfter = (tl: Timeline, trackId: string, at: number) =>
  tl.store.clips(trackId).find((c) => c.start >= at)?.start ?? Number.POSITIVE_INFINITY;

export interface PutSound {
  start: number;
  trackId?: string | undefined;
  newTrack?: boolean;
  insert?: boolean | undefined;
  until?: number;
}
const FRESH = "tmp_track";

// adds a sound; music given an end is repeated or cut to fill the time up to it
export function writeSound(tl: Timeline, asset: Asset, to: PutSound): TimelineOpInput[] {
  const { fps } = tl.store.project;
  const len = sourceFrames(asset, fps);
  const { start, insert } = to;
  const ops: TimelineOpInput[] = tl.store.asset(asset.id) ? [] : [{ op: "add_asset", asset }];
  const fresh = () => {
    ops.push({ op: "add_track", as: FRESH, kind: "audio" });
    return FRESH;
  };
  let track = to.newTrack ? fresh() : to.trackId;
  const next = track ? freeAfter(tl, track, start) : Number.POSITIVE_INFINITY;
  const until = insert ? 0 : Math.min(to.until ?? 0, next);
  if (until <= start) {
    const props = { asset: asset.id };
    const where = { ...(track && { trackId: track }), ...(insert && { insert }) };
    ops.push({ op: "add", as: "tmp_sound", type: "audio", start, dur: len, props, ...where });
    return ops;
  }
  track ??=
    tl.store.tracks("audio").find((t) => isFree(tl.store.clips(t.id), start, until - start))?.id ??
    fresh();
  const parts = [...repeats(len, 0, start, until, fps)];
  const group = parts.length > 1 ? tl.newId() : undefined;
  parts.forEach(({ props, ...at }, i) => {
    const all = { asset: asset.id, ...props, ...(group && { group }) };
    ops.push({ op: "add", as: `tmp_sound${i}`, type: "audio", trackId: track, ...at, props: all });
  });
  return ops;
}

// sound that is there already, repeated after its last part or cut so that it ends at `until`
export function repeatTo(
  tl: Timeline,
  clips: readonly AudioClip[],
  until: number,
): TimelineOpInput[] {
  const { fps } = tl.store.project;
  const last = [...clips].sort((a, b) => a.start - b.start).at(-1);
  const asset = last && tl.store.asset(last.asset);
  if (!last || !asset) return [];
  const end = Math.min(until, freeAfter(tl, last.trackId, endOf(last)));
  if (end <= last.start) return [];
  const [first, ...rest] = repeats(sourceFrames(asset, fps), last.in, last.start, end, fps);
  const group = last.group ?? (rest.length ? tl.newId() : undefined);
  const { asset: id, volume } = last;
  return [
    { op: "trim", id: last.id, edge: "end", to: first!.start + first!.dur },
    {
      op: "update",
      id: last.id,
      props: { fadeOut: first!.props.fadeOut, ...(group && { group }) },
    },
    ...rest.map(
      ({ props, ...at }, i): TimelineOpInput => ({
        op: "add",
        as: `tmp_sound${i}`,
        type: "audio",
        trackId: last.trackId,
        ...at,
        props: { asset: id, volume, ...props, group },
      }),
    ),
  ];
}

export type Said = readonly [from: number, to: number];
const [LOW, DOWN, UP, PAUSE] = [0.22, 0.35, 0.8, 1.4];

// keys that turn a sound down while somebody speaks, or null when nobody does during it
export function keysUnder(clip: AudioClip, said: readonly Said[], fps: number): Key[] | null {
  const spans: [number, number][] = [];
  for (const [a, b] of [...said].sort((x, y) => x[0] - y[0])) {
    const last = spans.at(-1);
    if (last && a - last[1] < PAUSE * fps) last[1] = Math.max(last[1], b);
    else spans.push([a, b]);
  }
  const at = (frame: number) => Math.round(frame - clip.start);
  const keys = spans
    .filter(([a, b]) => b + UP * fps > clip.start && a - DOWN * fps < endOf(clip))
    .flatMap(([a, b]): Key[] => [
      { at: at(a - DOWN * fps), value: clip.volume, ease: "in-out" },
      { at: at(a), value: clip.volume * LOW, ease: "linear" },
      { at: at(b), value: clip.volume * LOW, ease: "in-out" },
      { at: at(b + UP * fps), value: clip.volume, ease: "linear" },
    ]);
  return keys.length ? keys : null;
}
