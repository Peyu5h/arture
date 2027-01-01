import { type Command as Any, ready } from "@/lib/command";
import type { Session } from "../session";

export const GROUPS = ["Tools", "Edit", "Selection", "Layers", "Picture", "View"] as const;
export type Group = (typeof GROUPS)[number];
export type Command = Any<Session, Group>;
type More = Pick<Command, "keys" | "icon" | "danger" | "asks" | "name" | "when">;
type Row = readonly [id: string, label: string, run: Command["run"], more?: More];

export const commands = (group: Group, rows: readonly Row[]): Command[] =>
  rows.map(([id, label, run, more]) => ({ id, label, group, run, ...more }));

// while something is worked out one can only look around
export const can = (s: Session, c: Command) => (!s.busy || c.group === "View") && ready(s, c);

export const some = (s: Session) => !s.photo.empty;
export const one = (s: Session) => !!s.layer;
export const free = (s: Session) => !!s.layer && !s.layer.locked;
export const chosen = (s: Session) => !!s.chosen;
