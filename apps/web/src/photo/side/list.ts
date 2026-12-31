import { Aperture, History, Images, Layers, Shapes, SlidersHorizontal, Type } from "lucide-react";
import type { RailItem } from "@/components/frame/rail";

export type Panel = "looks" | "photos" | "text" | "shapes" | "adjust" | "layers" | "history";
// light and layers lie on the right where there is room
export const PANELS: readonly RailItem<Panel>[] = [
  { id: "looks", label: "Looks", Icon: Aperture },
  { id: "photos", label: "Photos", Icon: Images },
  { id: "text", label: "Text", Icon: Type },
  { id: "shapes", label: "Shapes", Icon: Shapes },
  { id: "adjust", label: "Adjust", Icon: SlidersHorizontal, className: "lg:hidden" },
  { id: "layers", label: "Layers", Icon: Layers, className: "lg:hidden" },
  { id: "history", label: "History", Icon: History },
];
