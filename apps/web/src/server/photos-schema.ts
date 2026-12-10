import { z } from "zod";

export const Photo = z.object({
  id: z.string(),
  provider: z.enum(["unsplash", "pexels", "pixabay"]),
  w: z.number(),
  h: z.number(),
  thumb: z.string().url(),
  full: z.string().url(),
  alt: z.string(),
  color: z.string().optional(),
  author: z.string(),
  authorUrl: z.string().url(),
  track: z.string().url().optional(),
});
export type Photo = z.infer<typeof Photo>;
