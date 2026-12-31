import {
  Files,
  History,
  SlidersHorizontal,
  StickyNote,
  TableOfContents,
  TextSearch,
} from "lucide-react";
import type { RailItem } from "@/components/frame/rail";

export type Panel = "pages" | "contents" | "notes" | "find" | "history" | "settings";
// settings lie on the right where there is room
export const PANELS: readonly RailItem<Panel>[] = [
  { id: "pages", label: "Pages", Icon: Files },
  { id: "contents", label: "Contents", Icon: TableOfContents },
  { id: "notes", label: "Notes", Icon: StickyNote },
  { id: "find", label: "Find", Icon: TextSearch },
  { id: "settings", label: "Settings", Icon: SlidersHorizontal, className: "lg:hidden" },
  { id: "history", label: "History", Icon: History },
];
