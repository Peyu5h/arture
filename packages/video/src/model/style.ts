import { Color } from "@arture/schema";
import { z } from "zod";

const Length = z.number().int().min(1);

export const MotionType = z.enum([
  "fade",
  "rise",
  "slide",
  "pop",
  "blur",
  "mask",
  "wipe",
  "zoom",
  "shrink",
  "spin",
  "bounce",
  "swing",
  "flip",
  "jelly",
  "roll",
  "neon",
  "iris",
  "blinds",
  "split",
  "type-on",
  "words",
  "typewriter",
  "track",
  "count",
  "draw",
]);
export const Side = z.enum(["left", "right", "up", "down"]);
export const Motion = z.object({
  type: MotionType,
  dur: Length,
  by: z.enum(["line", "word", "letter"]).optional().describe("words one part after another"),
  from: Side.optional().describe("side it comes from or leaves to"),
});
export const LoopType = z.enum([
  "pulse",
  "drift",
  "bob",
  "sway",
  "spin",
  "blink",
  "zoom",
  "heartbeat",
  "shake",
  "jump",
]);
export const Loop = z.object({ type: LoopType, dur: Length.describe("of one round") });

export const TransitionType = z.enum([
  "crossfade",
  "fade-black",
  "slide",
  "push",
  "wipe",
  "zoom",
  "fade-white",
  "blur",
  "luma",
  "circle",
  "split",
  "clock",
  "whip",
  "page",
  "spin",
  "flip",
  "blinds",
  "tiles",
  "heart",
  "star",
  "glitch",
  "mosaic",
  "burn",
  "ripple",
  "shake",
  "rush",
]);
export const Transition = z.object({
  type: TransitionType,
  dur: Length.describe("centred on the cut"),
  from: Side.optional().describe("side the new clip comes from"),
});
export type TransitionType = z.infer<typeof TransitionType>;
export type Transition = z.infer<typeof Transition>;

// how anything on the picture arrives, leaves and moves in between
export const motions = {
  enter: Motion.optional().describe("at the clip's start"),
  exit: Motion.optional().describe("before its end"),
  loop: Loop.optional(),
};

export const Anchor = z.enum([
  "center",
  "left",
  "right",
  "top",
  "bottom",
  "top-left",
  "top-right",
  "bottom-left",
  "bottom-right",
]);
export const Mark = z.object({
  type: z.enum(["highlight", "underline", "strike", "ink"]),
  color: Color,
  on: z.string().max(200).optional().describe("only these words of the text"),
  ink: Color.optional().describe("colour of the words on it"),
});
export const Outline = z.object({ color: Color, width: z.number().min(0).max(0.5) });
export const Shadow = z.object({
  color: Color,
  x: z.number().min(-2).max(2).default(0),
  y: z.number().min(-2).max(2).default(0),
  blur: z.number().min(0).max(3).default(0),
});

// lengths are parts of the letters' size, so a look holds at any size
export const textLook = {
  italic: z.boolean().optional(),
  caps: z.boolean().optional().describe("shown in capitals"),
  spacing: z.number().min(-0.2).max(2).optional().describe("between letters, in parts of size"),
  lineHeight: z.number().min(0.6).max(3).optional(),
  radius: z.number().min(0).max(2).optional().describe("of the box, in parts of size"),
  pad: z.number().min(0).max(2).optional().describe("inside the box, in parts of size"),
  outline: Outline.optional(),
  shadow: Shadow.optional(),
  mark: Mark.optional(),
  anchor: Anchor.optional().describe("the point of the words that is at x, y"),
};

export const shapeLook = {
  shape: z.enum(["rect", "ellipse", "path"]).default("rect").describe("a thin rect is a line"),
  w: z.number().min(1).max(7680).default(400),
  h: z.number().min(1).max(7680).default(400),
  color: Color.optional().describe("inside"),
  stroke: z.object({ color: Color, width: z.number().min(0).max(1000) }).optional(),
  radius: z.number().min(0).max(4000).optional().describe("of a rect's corners, in px"),
  // a drawing of one path, in a box of its own that is stretched to w and h
  d: z.string().max(60_000).optional(),
  box: z.tuple([z.number().positive(), z.number().positive()]).optional(),
  evenodd: z.boolean().optional(),
  name: z.string().max(80).optional(),
};

export type MotionType = z.infer<typeof MotionType>;
export type Motion = z.infer<typeof Motion>;
export type LoopType = z.infer<typeof LoopType>;
export type Loop = z.infer<typeof Loop>;
export type Side = z.infer<typeof Side>;
export type Anchor = z.infer<typeof Anchor>;
export type Mark = z.infer<typeof Mark>;

// -1, 0 or 1 across and down: which side of its box a clip is held by
export function heldBy(anchor: Anchor = "center") {
  const has = (side: string) => Number(anchor.includes(side));
  return [has("right") - has("left"), has("bottom") - has("top")] as const;
}
