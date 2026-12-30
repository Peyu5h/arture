import type { LucideIcon } from "lucide-react";

// something that can be done in an editor: its keys, menus and search all read it from here
export type Command<C, G extends string = string> = {
  id: string;
  label: string;
  group: G;
  keys?: string;
  icon?: LucideIcon;
  danger?: boolean;
  // what it is called while one of two things can happen
  name?: (c: C) => string;
  when?: (c: C) => boolean;
  run: (c: C) => void;
};
export const ready = <C>(c: C, { when }: { when?: (c: C) => boolean }) => when?.(c) ?? true;
