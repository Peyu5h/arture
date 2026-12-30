import type { Mode } from "@arture/photo/render";
import {
  Blend,
  Brush,
  Crop,
  Eraser,
  Hand,
  type LucideIcon,
  Move,
  PaintBucket,
  Pipette,
  Sparkle,
  Stamp,
  Wand,
  ZoomIn,
} from "lucide-react";

type Tool = { id: string; label: string; key: string; Icon: LucideIcon };
export const TOOLS = [
  { id: "move", label: "Move", key: "V", Icon: Move },
  { id: "crop", label: "Crop", key: "C", Icon: Crop },
  { id: "brush", label: "Brush", key: "B", Icon: Brush },
  { id: "eraser", label: "Eraser", key: "E", Icon: Eraser },
  { id: "heal", label: "Heal a spot", key: "J", Icon: Sparkle },
  { id: "clone", label: "Clone", key: "S", Icon: Stamp },
  { id: "retouch", label: "Retouch", key: "R", Icon: Wand },
  { id: "bucket", label: "Fill", key: "G", Icon: PaintBucket },
  { id: "gradient", label: "Gradient", key: "Shift G", Icon: Blend },
  { id: "pick", label: "Pick a colour", key: "I", Icon: Pipette },
  { id: "hand", label: "Hand", key: "H", Icon: Hand },
  { id: "zoom", label: "Zoom", key: "Z", Icon: ZoomIn },
] as const satisfies readonly Tool[];
export type ToolId = (typeof TOOLS)[number]["id"];
// those that are drawn with
export const PAINTS: ReadonlySet<ToolId> = new Set([
  "brush",
  "eraser",
  "heal",
  "clone",
  "retouch",
] as const);

export type Tip = { size: number; hardness: number; opacity: number };
export const TIPS = {
  brush: { size: 60, hardness: 80, opacity: 100 },
  eraser: { size: 80, hardness: 60, opacity: 100 },
  heal: { size: 40, hardness: 80, opacity: 100 },
  clone: { size: 80, hardness: 40, opacity: 100 },
  retouch: { size: 120, hardness: 10, opacity: 50 },
  bucket: { size: 1, hardness: 100, opacity: 100 },
  gradient: { size: 1, hardness: 100, opacity: 100 },
} satisfies Partial<Record<ToolId, Tip>>;

export const RETOUCH = [
  ["lighten", "Lighten"],
  ["darken", "Darken"],
  ["blur", "Blur"],
  ["sharpen", "Sharpen"],
  ["smudge", "Smudge"],
  ["saturate", "More colour"],
  ["desaturate", "Less colour"],
] as const satisfies readonly (readonly [Mode, string])[];
export type Retouch = (typeof RETOUCH)[number][0];
