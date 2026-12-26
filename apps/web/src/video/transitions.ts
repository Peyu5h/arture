import {
  type Clip,
  isVisual,
  joinInto,
  type Transition,
  type TransitionType,
  touching,
} from "@arture/video";
import type { Session } from "./session";

export const TRANSITIONS: { value: TransitionType; label: string }[] = [
  { value: "crossfade", label: "Crossfade" },
  { value: "fade-black", label: "Fade through black" },
  { value: "fade-white", label: "Fade through white" },
  { value: "blur", label: "Blur" },
  { value: "luma", label: "Luma fade" },
  { value: "slide", label: "Slide" },
  { value: "push", label: "Push" },
  { value: "whip", label: "Whip pan" },
  { value: "wipe", label: "Wipe" },
  { value: "split", label: "Split" },
  { value: "circle", label: "Circle" },
  { value: "clock", label: "Clock" },
  { value: "zoom", label: "Zoom" },
  { value: "page", label: "Page turn" },
];

// the cut a clip starts at: what may change there and what does
export function cutOf(session: Session, clip: Clip) {
  const clips = session.cut().tracks.find((t) => t.id === clip.trackId)?.clips ?? [];
  const i = clips.findIndex((c) => c.id === clip.id);
  const before = isVisual(clip) ? touching(clips, i) : null;
  return before && { before, join: joinInto(clips, i), most: Math.min(before.dur, clip.dur) };
}

export function setTransition(session: Session, clip: Clip, transition: Transition | null) {
  session.apply("Transition", [{ op: "update", id: clip.id, props: { transition } }]);
  // the middle of it goes on the stage, so the choice can be seen
  if (transition && !session.player.getState().playing) session.player.seek(clip.start);
}
