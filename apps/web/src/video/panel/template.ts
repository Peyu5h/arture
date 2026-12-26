import { toast } from "@arture/ui";
import type { Asset } from "@arture/video";
import {
  fillSlots,
  slotsOf,
  TEMPLATES,
  type VideoTemplate,
  writeTemplate,
} from "@arture/video/library";
import type { Session } from "../session";

// the whole of it at the end of the edit, or as the edit where there is none yet
export function addTemplate(session: Session, t: VideoTemplate) {
  const start = session.tl.store.end;
  const r = session.apply(`Add ${t.title.toLowerCase()}`, writeTemplate(session.tl, t));
  if (r.errors[0]) toast("That could not be added", { description: r.errors[0].message });
  session.tl.select([]);
  session.player.seek(start);
}

export function startFrom(session: Session, slug: string) {
  const t = TEMPLATES.find((x) => x.slug === slug);
  if (t && !session.tl.store.end) addTemplate(session, t);
}

// own pictures and videos take the places of the samples, in the order they are seen
export function fillIn(session: Session, assets: readonly Asset[]) {
  const seen = assets.filter((a) => a.kind !== "audio");
  const pairs = slotsOf(session.tl)
    .slice(0, seen.length)
    .map((slot, i) => [slot, seen[i]!] as const);
  if (!pairs[0]) return;
  session.apply("Use your own", fillSlots(session.tl, pairs));
  session.player.seek(pairs[0][0].start);
}
