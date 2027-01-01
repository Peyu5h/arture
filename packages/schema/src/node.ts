import { z } from "zod";

export const Color = z.string().regex(/^#[0-9a-fA-F]{6}([0-9a-fA-F]{2})?$/);

export const Gradient = z.object({
  t: z.enum(["linear", "radial"]),
  stops: z.array(z.object({ o: z.number().min(0).max(1), c: Color })).min(2),
  angle: z.number().optional(),
});

export const Paint = z.discriminatedUnion("t", [
  z.object({ t: z.literal("solid"), color: Color }),
  Gradient,
  z.object({
    t: z.literal("image"),
    asset: z.string(),
    fit: z.enum(["fill", "fit", "crop", "tile"]),
  }),
]);

export const Stroke = z.object({
  paint: Paint,
  width: z.number().min(0),
  align: z.enum(["inside", "center", "outside"]).default("inside"),
  dash: z.array(z.number()).optional(),
});

export const Effect = z.discriminatedUnion("t", [
  z.object({
    t: z.literal("shadow"),
    x: z.number(),
    y: z.number(),
    blur: z.number().min(0),
    spread: z.number().optional(),
    color: Color,
  }),
  z.object({ t: z.literal("blur"), r: z.number().min(0) }),
]);

// how a layer mixes with what is under it; the names canvas, css and pdf share
export const BLENDS = [
  "multiply",
  "screen",
  "overlay",
  "darken",
  "lighten",
  "soft-light",
  "difference",
  "color",
  "luminosity",
] as const;
export const Blend = z.enum(BLENDS);

// photo tones: gray 0 to 1, the rest 1 is unchanged
export const Adjust = z.object({
  gray: z.number().min(0).max(1).optional(),
  brightness: z.number().min(0).max(3).optional(),
  contrast: z.number().min(0).max(3).optional(),
  saturate: z.number().min(0).max(3).optional(),
});

export const TextRun = z.object({
  text: z.string(),
  font: z.string(),
  weight: z.number().int().min(100).max(900),
  size: z.number().positive(),
  color: Color,
  italic: z.boolean().optional(),
  underline: z.boolean().optional(),
  spacing: z.number().optional(),
});

export const Radius = z.union([
  z.number().min(0),
  z.tuple([z.number(), z.number(), z.number(), z.number()]),
]);

export const Layout = z.object({
  mode: z.enum(["none", "row", "col", "grid", "stack"]),
  gap: z.number().min(0).default(0),
  padding: z.tuple([z.number(), z.number(), z.number(), z.number()]).default([0, 0, 0, 0]),
  align: z.enum(["start", "center", "end", "stretch"]).default("start"),
  justify: z.enum(["start", "center", "end", "between"]).default("start"),
  cols: z.number().int().positive().optional(),
});

// mirrored left to right, top to bottom, or both
export const Flip = z.enum(["x", "y", "xy"]);

export const Sizing = z.enum(["fixed", "hug", "fill"]);

const base = {
  id: z.string(),
  parentId: z.string().nullable(),
  index: z.string(),
  name: z.string().optional(),
  x: z.number(),
  y: z.number(),
  w: z.number().min(0),
  h: z.number().min(0),
  rotation: z.number().default(0),
  opacity: z.number().min(0).max(1).default(1),
  visible: z.boolean().default(true),
  locked: z.boolean().default(false),
  sizingW: Sizing.default("fixed"),
  sizingH: Sizing.default("fixed"),
  effects: z.array(Effect).optional(),
  blend: Blend.optional(),
  role: z.string().optional(),
  bind: z.string().optional(),
};

const shape = { fills: z.array(Paint).default([]), strokes: z.array(Stroke).default([]) };

export const Transition = z.enum(["fade", "push"]);

export const PageNode = z.object({
  ...base,
  type: z.literal("page"),
  background: z.union([Color, Gradient]).default("#ffffff"),
  // what the speaker says; never drawn
  notes: z.string().max(5000).optional(),
  // passed over when presenting; drawn as ever everywhere else
  skipped: z.boolean().optional(),
  // how it comes on when presenting; a plain cut when absent
  transition: Transition.optional(),
  // the page of an opened pdf that lies under it: the file by its hash, how far it was turned, and
  // the strings taken out of it, each by its number of `strings` with the room it took
  source: z
    .object({
      file: z.string(),
      page: z.number().int().min(0),
      turn: z.union([z.literal(0), z.literal(90), z.literal(180), z.literal(270)]),
      // px cut away at the top, right, bottom and left, the way it is turned
      off: z.tuple([z.number(), z.number(), z.number(), z.number()]).optional(),
      gone: z.array(z.tuple([z.number().int().min(0), z.number()])).default([]),
      strings: z.number().int().min(0).default(0),
    })
    .optional(),
  // what a slide was made from, so it can be made again: a SlideBrief of ai-client
  brief: z.record(z.string(), z.unknown()).optional(),
});
export const FrameNode = z.object({
  ...base,
  ...shape,
  type: z.literal("frame"),
  radius: Radius.default(0),
  clip: z.boolean().default(true),
  layout: Layout.optional(),
});
export const RectNode = z.object({
  ...base,
  ...shape,
  type: z.literal("rect"),
  radius: Radius.default(0),
});
export const EllipseNode = z.object({ ...base, ...shape, type: z.literal("ellipse") });
export const LineNode = z.object({
  ...base,
  type: z.literal("line"),
  strokes: z.array(Stroke).default([]),
});
export const PathNode = z.object({
  ...base,
  ...shape,
  type: z.literal("path"),
  d: z.string(),
  // coordinate box of d, scaled to w by h when drawn; absent means d is in node pixels
  viewBox: z.tuple([z.number().positive(), z.number().positive()]).optional(),
  fillRule: z.enum(["nonzero", "evenodd"]).default("nonzero"),
  flip: Flip.optional(),
});
export const TextNode = z.object({
  ...base,
  type: z.literal("text"),
  runs: z.array(TextRun).min(1),
  // outlines around the letters; see-through run colours leave only the outline
  strokes: z.array(Stroke).optional(),
  align: z.enum(["left", "center", "right", "justify"]).default("left"),
  valign: z.enum(["top", "middle", "bottom"]).default("top"),
  lineHeight: z.number().positive().default(1.2),
  autoSize: z.enum(["fixed", "width", "height"]).default("height"),
  // degrees of a circle one line of words runs round: over the top, below 0 under the bottom
  curve: z.number().min(-360).max(360).optional(),
});
export const ImageNode = z.object({
  ...base,
  type: z.literal("image"),
  asset: z.string(),
  fit: z.enum(["fill", "fit", "crop"]).default("fill"),
  // crop mode: the source point kept in view (0..1) and how far in past cover
  crop: z
    .object({
      x: z.number().min(0).max(1),
      y: z.number().min(0).max(1),
      zoom: z.number().min(1).max(8),
    })
    .optional(),
  radius: Radius.default(0),
  // svg path in a 100 by 100 box, stretched over the photo; only what is inside shows
  mask: z.string().optional(),
  adjust: Adjust.optional(),
  flip: Flip.optional(),
});
export const GroupNode = z.object({ ...base, type: z.literal("group") });

export const Node = z.discriminatedUnion("type", [
  PageNode,
  FrameNode,
  RectNode,
  EllipseNode,
  LineNode,
  PathNode,
  TextNode,
  ImageNode,
  GroupNode,
]);

export type Gradient = z.infer<typeof Gradient>;
export type Paint = z.infer<typeof Paint>;
export type Stroke = z.infer<typeof Stroke>;
export type Effect = z.infer<typeof Effect>;
export type TextRun = z.infer<typeof TextRun>;
export type Layout = z.infer<typeof Layout>;
export type Transition = z.infer<typeof Transition>;
export type Node = z.infer<typeof Node>;
export type NodeType = Node["type"];
export type NodeOf<T extends NodeType> = Extract<Node, { type: T }>;

export const NODE_TYPES = Node.options.map((o) => o.shape.type.value) as NodeType[];

// -1 along an axis the layer is mirrored on, else 1
export function mirrored(n: Node): [number, number] {
  const flip = "flip" in n ? (n.flip ?? "") : "";
  return [flip.includes("x") ? -1 : 1, flip.includes("y") ? -1 : 1];
}
