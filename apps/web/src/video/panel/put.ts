import { toast } from "@arture/ui";
import type { TimelineOpInput } from "@arture/video";
import type { Session } from "../session";

// applies what adds something from a panel, selects it and goes to where it can be seen
export function put(session: Session, label: string, ops: TimelineOpInput[], look?: number) {
  const r = session.apply(label, ops);
  if (r.errors[0]) toast("That could not be added", { description: r.errors[0].message });
  const made = Object.values(r.ids).filter((id) => session.tl.store.clip(id));
  if (!made.length) return made;
  session.tl.select(made);
  if (look !== undefined && !session.player.getState().playing) session.player.seek(look);
  return made;
}
