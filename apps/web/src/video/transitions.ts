import { type Clip, isVisual, joinInto, type Transition, touching } from "@arture/video";
import { TRANSITIONS as STYLES } from "@arture/video/library";
import type { Session } from "./session";

// one for each kind; the ones that differ only in their side go by the first
export const TRANSITIONS = [
  ...new Map(STYLES.toReversed().map((t) => [t.type, { value: t.type, label: t.name }])).values(),
].reverse();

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
