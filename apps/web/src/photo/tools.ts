import { Brush, Crop, Eraser, Hand, type LucideIcon, Move, Pipette, ZoomIn } from "lucide-react";

type Tool = { id: string; label: string; key: string; Icon: LucideIcon };
export const TOOLS = [
  { id: "move", label: "Move", key: "V", Icon: Move },
  { id: "crop", label: "Crop", key: "C", Icon: Crop },
  { id: "brush", label: "Brush", key: "B", Icon: Brush },
  { id: "eraser", label: "Eraser", key: "E", Icon: Eraser },
  { id: "pick", label: "Pick a colour", key: "I", Icon: Pipette },
  { id: "hand", label: "Hand", key: "H", Icon: Hand },
  { id: "zoom", label: "Zoom", key: "Z", Icon: ZoomIn },
] as const satisfies readonly Tool[];
export type ToolId = (typeof TOOLS)[number]["id"];
