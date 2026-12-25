import type { LucideIcon } from "lucide-react";
import type { Session } from "../session";
import type { TimelineView } from "../timeline/view";

export interface Ctx {
  session: Session;
  view: TimelineView;
  openExport: () => void;
}

export interface Command {
  id: string;
  label: string;
  // what it is called for what is chosen, where that differs
  name?: (c: Ctx) => string;
  group: "Playback" | "Edit" | "Picture" | "View" | "File";
  keys?: string;
  icon?: LucideIcon;
  danger?: boolean;
  when?: (c: Ctx) => boolean;
  run: (c: Ctx) => void;
}
