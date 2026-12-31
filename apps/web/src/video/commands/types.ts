import type { Command as Any } from "@/lib/command";
import type { Session } from "../session";
import type { TimelineView } from "../timeline/view";

export interface Ctx {
  session: Session;
  view: TimelineView;
  openExport: () => void;
  // opens the list of all actions
  search: () => void;
}

export const GROUPS = ["Playback", "Edit", "Picture", "View", "File"] as const;
export type Command = Any<Ctx, (typeof GROUPS)[number]>;
