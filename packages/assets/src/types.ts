import { z } from "zod";

export const Kind = z.enum(["icon", "sticker", "illustration", "shape"]);
export const Style = z.enum(["line", "fill", "color"]);
export const STYLES = Style.options;

export const SetInfo = z.object({
  id: z.string(),
  name: z.string(),
  licence: z.string(),
  kind: Kind,
  vb: z.number().positive(),
  cats: z.array(z.string()).optional(),
});

// one row per item: name, set index, style index, chunk index (icons) or -1 (svg files),
// then the item's category index in its set's cats when the set has them
export const Library = z.object({
  v: z.literal(1),
  sets: z.array(SetInfo),
  items: z.array(
    z.tuple([z.string(), z.number().int(), z.number().int(), z.number().int()]).rest(z.number()),
  ),
  // idea -> words its designers filed it under
  tags: z.record(z.string(), z.string()).default({}),
});

// what a query is about: ideas in the library, our own shapes and templates, best first, 0 to 1
const Ranked = z.array(z.tuple([z.string(), z.number()]));
export const Related = z.object({
  ideas: Ranked,
  shapes: Ranked,
  templates: Ranked.optional(),
});

// mono icons: mode (f fill, s stroke), path data, stroke width, 1 when evenodd
export const Chunk = z.record(
  z.string(),
  z.tuple([z.enum(["f", "s"]), z.string(), z.number(), z.number()]),
);

export type Kind = z.infer<typeof Kind>;
export type Style = z.infer<typeof Style>;
export type SetInfo = z.infer<typeof SetInfo>;
export type Library = z.input<typeof Library>;
export type Related = z.infer<typeof Related>;
export type Chunk = z.infer<typeof Chunk>;
