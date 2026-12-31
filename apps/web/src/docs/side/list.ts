import { FileText, History, MessageSquare, SquarePlus, TableOfContents } from "lucide-react";
import type { RailItem } from "@/components/frame/rail";

export type Panel = "pages" | "outline" | "blocks" | "comments" | "history";
export const panels = (comments: number): readonly RailItem<Panel>[] => [
  { id: "pages", label: "Pages", Icon: FileText },
  { id: "outline", label: "Outline", Icon: TableOfContents },
  { id: "blocks", label: "Blocks", Icon: SquarePlus },
  { id: "comments", label: "Comments", Icon: MessageSquare, count: comments },
  { id: "history", label: "History", Icon: History },
];
