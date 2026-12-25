import { atRest, type Clip, restAt } from "@arture/video";
import { flushSync } from "react-dom";
import type { Session } from "./session";

// stops what plays and goes to where a clip can be seen, so it can be worked on at once
export function bring({ player }: Session, clip: Clip) {
  if (clip.type === "audio") return;
  player.pause();
  if (!atRest(clip, player.frame - clip.start)) player.seek(clip.start + restAt(clip));
}

// a clip somebody pressed: chosen, or with `add` put among the others or taken out
export function choose(session: Session, id: string, add = false) {
  const { tl } = session;
  const clip = tl.store.clip(id);
  if (!clip) return;
  if (add) {
    const { selected } = tl;
    return tl.select(selected.includes(id) ? selected.filter((x) => x !== id) : [...selected, id]);
  }
  tl.select([id]);
  bring(session, clip);
}

// puts the caret in a text on the picture. it is drawn before this returns, since a phone only
// opens its keyboard for a field focused by the tap itself
export function typeInto(session: Session, id: string) {
  flushSync(() => {
    choose(session, id);
    session.use({ name: "type", id });
  });
}
