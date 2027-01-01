import { History, ListChecks, Rows3, SwatchBook } from "lucide-react";
import type { RailItem } from "@/components/frame/rail";

export type Panel = "content" | "design" | "check" | "history";
export const panels = (open: number): readonly RailItem<Panel>[] => [
  { id: "content", label: "Content", Icon: Rows3 },
  { id: "design", label: "Design", Icon: SwatchBook },
  { id: "check", label: "Check", Icon: ListChecks, count: open },
  { id: "history", label: "History", Icon: History },
];
