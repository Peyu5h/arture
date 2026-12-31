import type { Mode } from "@arture/photo/render";
import {
  Blend,
  Brush,
  Contrast,
  Crop,
  Eraser,
  Hand,
  Lasso,
  type LucideIcon,
  Move,
  PaintBucket,
  Pipette,
  Shapes,
  Sparkle,
  SquareDashed,
  SquareDashedMousePointer,
  Stamp,
  Type,
  WandSparkles,
  ZoomIn,
} from "lucide-react";

type Tool = { id: string; label: string; key: string; Icon: LucideIcon };
// those that belong together share a place in the header
export const PLACES = [
  [{ id: "move", label: "Move", key: "V", Icon: Move }],
  [{ id: "crop", label: "Crop", key: "C", Icon: Crop }],
  [
    { id: "frame", label: "Select a box", key: "M", Icon: SquareDashed },
    { id: "lasso", label: "Select freely", key: "L", Icon: Lasso },
    { id: "sweep", label: "Select with a brush", key: "Q", Icon: SquareDashedMousePointer },
    { id: "wand", label: "Select what is alike", key: "W", Icon: WandSparkles },
  ],
  [
    { id: "brush", label: "Brush", key: "B", Icon: Brush },
    { id: "eraser", label: "Eraser", key: "E", Icon: Eraser },
  ],
  [
    { id: "heal", label: "Heal a spot", key: "J", Icon: Sparkle },
    { id: "clone", label: "Clone", key: "S", Icon: Stamp },
    { id: "retouch", label: "Retouch", key: "R", Icon: Contrast },
  ],
  [{ id: "text", label: "Text", key: "T", Icon: Type }],
  [{ id: "shape", label: "Shape", key: "U", Icon: Shapes }],
  [
    { id: "bucket", label: "Fill", key: "G", Icon: PaintBucket },
    { id: "gradient", label: "Gradient", key: "Shift G", Icon: Blend },
  ],
  [{ id: "pick", label: "Pick a colour", key: "I", Icon: Pipette }],
  [
    { id: "hand", label: "Hand", key: "H", Icon: Hand },
    { id: "zoom", label: "Zoom", key: "Z", Icon: ZoomIn },
  ],
] as const satisfies readonly (readonly Tool[])[];
export const TOOLS = PLACES.flat();
export type ToolId = (typeof PLACES)[number][number]["id"];
// those that have a round tip
export const PAINTS: ReadonlySet<ToolId> = new Set([
  "brush",
  "eraser",
  "heal",
  "clone",
  "retouch",
  "sweep",
] as const);
export const CHOOSES: ReadonlySet<ToolId> = new Set(["frame", "lasso", "sweep", "wand"] as const);

export type Tip = { size: number; hardness: number; opacity: number };
export const TIPS = {
  sweep: { size: 80, hardness: 100, opacity: 100 },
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
