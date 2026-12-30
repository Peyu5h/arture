import { z } from "zod";

export const Hex = z.string().regex(/^#[0-9a-fA-F]{6}$/, "a colour like #1d4ed8");
export const FontFace = z.object({
  family: z.string().min(1).max(80),
  weight: z.number().int().min(100).max(900),
});

// a user's brand: up to five colours (first is the main one), two faces and a logo
export const BrandKit = z.object({
  name: z.string().max(60),
  colors: z.array(Hex).min(1).max(5),
  heading: FontFace,
  body: FontFace,
  logo: z
    .object({ sha: z.string().max(80), w: z.number().positive(), h: z.number().positive() })
    .optional(),
  // Arture keeps to it in new designs without being told
  auto: z.boolean().default(true),
});
export type BrandKit = z.infer<typeof BrandKit>;
