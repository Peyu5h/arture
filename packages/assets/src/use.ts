import type { ShapeCat } from "./shapes";
import type { Kind } from "./types";

// where a thing belongs on a page, in the words a design agent chooses by. our own drawings say
// theirs one by one (drawn/types.ts)
export const KIND_USE: Record<Kind, string> = {
  shape: "geometric shape",
  icon: "icon beside words",
  sticker: "playful accent",
  illustration: "spot illustration",
  object: "3d object",
};
export const SHAPE_USE: Record<ShapeCat, string> = {
  basic: "geometric shape",
  abstract: "abstract shape",
  organic: "blob behind words",
  brush: "brush stroke behind words",
  paper: "label behind words",
  badge: "label behind words",
  frame: "frame",
  arrow: "arrow or pointer",
  callout: "speech bubble",
  decoration: "hand drawn accent",
  pattern: "background texture",
  divider: "divider line",
  ornament: "ornament",
  nature: "spot illustration",
};
