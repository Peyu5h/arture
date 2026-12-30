import type { EffectType } from "./effect";
import { type Clip, endOf, isVisual, type TransitionType, type VisualClip } from "./schema";
import type { Side } from "./style";

// the ones made with an effect, and with which
export const SHADED = {
  glitch: "glitch",
  mosaic: "mosaic",
  burn: "light-leak",
  ripple: "wave",
  shake: "shake",
  rush: "rush",
} as const satisfies Partial<Record<TransitionType, EffectType>>;
export const shaded = (t: TransitionType | undefined) => !!t && t in SHADED;

// two clips that touch, while one gives way to the other
export interface Join {
  out: VisualClip;
  into: VisualClip;
  type: TransitionType;
  side: Side | undefined;
  // first frame and length on the timeline, centred on the cut
  from: number;
  dur: number;
}

export const touching = (clips: readonly Clip[], i: number) => {
  const [before, c] = [clips[i - 1], clips[i]];
  return before && c && endOf(before) === c.start ? before : null;
};

// the transition into clips[i]; it takes at most half of each clip, so two on one clip never meet
export function joinInto(clips: readonly Clip[], i: number): Join | null {
  const into = clips[i];
  if (!into || !isVisual(into) || !into.transition) return null;
  const out = touching(clips, i);
  if (!out || !isVisual(out)) return null;
  const { type, dur: wanted, from: side } = into.transition;
  const dur = Math.min(wanted, out.dur, into.dur);
  return { out, into, type, side, from: into.start - Math.floor(dur / 2), dur };
}

// the transition going on at a frame, on a track whose clip there is clips[i]
export const joinAt = (clips: readonly Clip[], i: number, frame: number) =>
  [i, i + 1]
    .map((k) => joinInto(clips, k))
    .find((j) => j && j.from <= frame && frame < j.from + j.dur) ?? null;

// which clip each transition starts from, to tell later whether the two still touch
export type Pairs = Map<string, string>;
export function pairs(clips: readonly Clip[], into: Pairs = new Map()) {
  clips.forEach((c, i) => {
    const before = "transition" in c && c.transition && touching(clips, i);
    if (before) into.set(c.id, before.id);
  });
  return into;
}
