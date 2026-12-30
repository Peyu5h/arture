import { z } from "zod";

export const EffectType = z.enum([
  "glitch",
  "split",
  "vhs",
  "tv",
  "static",
  "night",
  "grain",
  "old-film",
  "light-leak",
  "glow",
  "flash",
  "flicker",
  "snow",
  "rain",
  "bokeh",
  "shake",
  "pulse",
  "wave",
  "rush",
  "double",
  "mosaic",
  "mirror",
  "kaleidoscope",
  "bulge",
  "grid",
  "halftone",
  "poster",
  "sketch",
  "negative",
  "thermal",
  "duotone",
]);
export type EffectType = z.infer<typeof EffectType>;

export const Effect = z.object({
  type: EffectType,
  amount: z.number().min(0).max(100).default(50),
});
export type Effect = z.infer<typeof Effect>;

export const MOST_EFFECTS = 4;
// put on in the order they are listed, over the look, each kind once
export const Effects = z
  .array(Effect)
  .max(MOST_EFFECTS)
  .overwrite((l) => [...new Map(l.map((e) => [e.type, e])).values()]);
