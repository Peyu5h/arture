import { Files, SlidersHorizontal, TableOfContents, TextSearch } from "lucide-react";
import type { RailItem } from "@/components/frame/rail";

export type Panel = "pages" | "contents" | "find" | "settings";
// the last lies on the right where there is room
export const PANELS: readonly RailItem<Panel>[] = [
  { id: "pages", label: "Pages", Icon: Files },
  { id: "contents", label: "Contents", Icon: TableOfContents },
  { id: "find", label: "Find", Icon: TextSearch },
  { id: "settings", label: "Settings", Icon: SlidersHorizontal, className: "lg:hidden" },
];
