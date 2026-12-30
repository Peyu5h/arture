import { z } from "zod";
import type { Size } from "./frame";

export const MaskShape = z.enum(["ellipse", "box", "line", "band", "heart", "star"]);
export type MaskShape = z.infer<typeof MaskShape>;

// what is left of a picture, in parts of its own width and height
export const Mask = z.object({
  shape: MaskShape,
  x: z.number().min(-1).max(1).default(0),
  y: z.number().min(-1).max(1).default(0),
  w: z.number().min(0.02).max(3).default(0.6),
  h: z.number().min(0.02).max(3).default(0.6),
  turn: z.number().min(-360).max(360).default(0),
  soft: z.number().min(0).max(100).default(0),
  // takes away what is inside instead
  out: z.boolean().default(false),
});
export type Mask = z.infer<typeof Mask>;

// a shape as it is first put on: even on every side, whatever the picture's own shape
export function maskOf(shape: MaskShape, { w, h }: Size): Mask {
  const side = 0.7 * Math.min(w, h);
  const part = shape === "band" ? { w: 1, h: 0.4 } : { w: side / w, h: side / h };
  return Mask.parse({ shape, ...part });
}
