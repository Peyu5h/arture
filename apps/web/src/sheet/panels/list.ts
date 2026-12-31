import { ChartColumn, SquareFunction } from "lucide-react";
import type { RailItem } from "@/components/frame/rail";

export type Panel = "functions" | "charts";
export const PANELS: readonly RailItem<Panel>[] = [
  { id: "functions", label: "Functions", Icon: SquareFunction },
  { id: "charts", label: "Charts", Icon: ChartColumn },
];
