import { z } from "zod";

export const Clip = z.object({
  id: z.string(),
  provider: z.enum(["pexels", "pixabay"]),
  w: z.number(),
  h: z.number(),
  seconds: z.number(),
  thumb: z.url(),
  // the smallest file, to look at in a panel
  preview: z.url(),
  files: z.array(z.object({ w: z.number(), h: z.number(), url: z.url() })).min(1),
  alt: z.string(),
  author: z.string(),
  authorUrl: z.url(),
  // its page there
  page: z.url(),
});
export type Clip = z.infer<typeof Clip>;

export const Clips = z.object({
  ok: z.literal(true),
  clips: z.array(Clip),
  errors: z.array(z.string()),
  missing: z.array(z.string()),
});
