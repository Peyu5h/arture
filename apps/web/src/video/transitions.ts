import { type Clip, isVisual, joinInto, type TransitionType, touching } from "@arture/video";
import type { Session } from "./session";

export const TRANSITIONS: { value: TransitionType; label: string }[] = [
  { value: "crossfade", label: "Crossfade" },
  { value: "fade-black", label: "Fade through black" },
  { value: "slide", label: "Slide" },
  { value: "push", label: "Push" },
  { value: "wipe", label: "Wipe" },
  { value: "zoom", label: "Zoom" },
];

// the cut a clip starts at: what may change there and what does
export function cutOf(session: Session, clip: Clip) {
  const clips = session.cut().tracks.find((t) => t.id === clip.trackId)?.clips ?? [];
  const i = clips.findIndex((c) => c.id === clip.id);
  const before = isVisual(clip) ? touching(clips, i) : null;
  return before && { before, join: joinInto(clips, i), most: Math.min(before.dur, clip.dur) };
}

export function setTransition(
  session: Session,
  clip: Clip,
  transition: { type: TransitionType; dur: number } | null,
) {
  session.apply("Transition", [{ op: "update", id: clip.id, props: { transition } }]);
  // the middle of it goes on the stage, so the choice can be seen
  if (transition && !session.player.getState().playing) session.player.seek(clip.start);
}
