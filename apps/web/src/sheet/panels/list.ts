import { ChartColumn, Highlighter, History, ListChecks, Sigma, SquareFunction } from "lucide-react";
import type { RailItem } from "@/components/frame/rail";

export type Panel = "functions" | "charts" | "summary" | "highlight" | "choices" | "history";
export const PANELS: readonly RailItem<Panel>[] = [
  { id: "functions", label: "Functions", Icon: SquareFunction },
  { id: "charts", label: "Charts", Icon: ChartColumn },
  { id: "summary", label: "Summary", Icon: Sigma },
  { id: "highlight", label: "Highlight", Icon: Highlighter },
  { id: "choices", label: "Choices", Icon: ListChecks },
  { id: "history", label: "History", Icon: History },
];
