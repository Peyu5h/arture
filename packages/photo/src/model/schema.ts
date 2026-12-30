import { Color, EllipseNode, Flip, Gradient, PathNode, RectNode, TextNode } from "@arture/schema";
import { z } from "zod";
import { Develop } from "./develop";

// weaker machines cannot hold a larger picture on their graphics card
export const SIDE = 8192;
// painted pixels are kept in square pieces of this many px
export const TILE = 256;

export const BLENDS = [
  "normal",
  "darken",
  "multiply",
  "color-burn",
  "lighten",
  "screen",
  "color-dodge",
  "add",
  "overlay",
  "soft-light",
  "hard-light",
  "difference",
  "exclusion",
  "hue",
  "saturation",
  "color",
  "luminosity",
] as const;
export const Blend = z.enum(BLENDS);
export type Blend = z.infer<typeof Blend>;

const side = z.number().positive();
// where a layer lies on the picture: its box before it is turned about its middle
export const Place = z.object({
  x: z.number(),
  y: z.number(),
  w: side,
  h: side,
  rotation: z.number().default(0),
  flip: Flip.optional(),
});
export type Place = z.infer<typeof Place>;

const base = {
  id: z.string(),
  index: z.string(),
  name: z.string().max(120),
  visible: z.boolean().default(true),
  locked: z.boolean().default(false),
  opacity: z.number().min(0).max(1).default(1),
  blend: Blend.default("normal"),
  // shows only where the layer under it does
  clip: z.boolean().default(false),
  develop: Develop.optional(),
  // the mask is there but not used, or used the other way round
  maskOff: z.boolean().optional(),
  maskFlip: z.boolean().optional(),
  ...Place.shape,
  // the px its painted pieces and its mask are counted in, stretched over the box
  size: z.tuple([side, side]),
};
const Shape = z.discriminatedUnion("type", [TextNode, RectNode, EllipseNode, PathNode]);

export const Layer = z.discriminatedUnion("type", [
  z.object({ ...base, type: z.literal("picture"), asset: z.string() }),
  z.object({ ...base, type: z.literal("paint") }),
  // words and shapes, as a design has them; the box of the layer is the one that counts
  z.object({ ...base, type: z.literal("node"), node: Shape }),
  // these cover everything, whatever their box; it places their mask and the run of a gradient
  z.object({ ...base, type: z.literal("fill"), fill: z.union([Color, Gradient]) }),
  z.object({ ...base, type: z.literal("adjust") }),
]);
export type Layer = z.infer<typeof Layer>;
export type LayerOf<T extends Layer["type"]> = Extract<Layer, { type: T }>;
// what can be moved about
export const hasBox = (l: Layer) => l.type !== "fill" && l.type !== "adjust";

export const Size = z.object({ w: side.max(SIDE), h: side.max(SIDE) });
export type Size = z.infer<typeof Size>;

// what is chosen: a raster kept like a painted piece, which may be coarser than the picture
export const Chosen = z.object({ id: z.string(), w: side, h: side });
export type Chosen = z.infer<typeof Chosen>;

// painted pieces of a layer or a mask, by the place of each: "0,3" is the fourth from the top
export type Pieces = ReadonlyMap<string, string>;
export type Mask = {
  // what a mask holds where nothing was painted: 1 shows, 0 hides
  base: 0 | 1;
  pieces: Pieces;
};
