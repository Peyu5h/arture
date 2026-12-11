import { z } from "zod";

export const Hex = z.string().regex(/^#[0-9a-fA-F]{6}$/, "a colour like #1d4ed8");
export const FontFace = z.object({
  family: z.string().min(1).max(80),
  weight: z.number().int().min(100).max(900),
});

// a user's brand: up to five colours (first is the main one) and two faces
export const BrandKit = z.object({
  name: z.string().max(60),
  colors: z.array(Hex).min(1).max(5),
  heading: FontFace,
  body: FontFace,
});
export type BrandKit = z.infer<typeof BrandKit>;
