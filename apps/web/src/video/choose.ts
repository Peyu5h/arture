import { atRest, type Clip, restAt } from "@arture/video";
import { flushSync } from "react-dom";
import type { Session, Tool } from "./session";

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
  const { selected } = tl;
  const all = groupOf(session, id);
  if (add)
    return tl.select(
      selected.includes(id)
        ? selected.filter((x) => !all.includes(x))
        : [...new Set([...selected, ...all])],
    );
  // pressed again, one of a group is meant by itself
  const alone = selected.includes(id) && selected.length === all.length;
  tl.select(alone ? [id] : all);
  bring(session, clip);
}

// a clip and those that go with it
export function groupOf({ tl }: Session, id: string) {
  const group = tl.store.clip(id)?.group;
  if (!group) return [id];
  return [...tl.store.allClips()].filter((c) => c.group === group).map((c) => c.id);
}

// puts the caret in a text on the picture. it is drawn before this returns, since a phone only
// opens its keyboard for a field focused by the tap itself
export const typeInto = (session: Session, id: string) => use(session, "type", id);
export const cropInto = (session: Session, id: string) => use(session, "crop", id);
function use(session: Session, name: Tool["name"], id: string) {
  const clip = session.tl.store.clip(id);
  if (!clip) return;
  flushSync(() => {
    session.tl.select([id]);
    bring(session, clip);
    session.use({ name, id });
  });
}
