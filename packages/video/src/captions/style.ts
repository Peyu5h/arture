import { Color } from "@arture/schema";
import { z } from "zod";

// frames from the clip's start; a trimmed clip keeps the words outside it, before 0 or past its end
export const Word = z.object({
  text: z.string().min(1).max(200),
  from: z.number(),
  to: z.number(),
});
export const MOST_WORDS = 500;
export const Words = z
  .array(Word)
  .min(1)
  .max(MOST_WORDS)
  // whoever wrote them, they are said in order and none ends before it begins
  .overwrite((l) =>
    l.map((w) => ({ ...w, to: Math.max(w.from, w.to) })).sort((a, b) => a.from - b.from),
  );

export const CaptionLook = z.enum(["plain", "boxed", "big", "one-word", "highlight"]);
// where the words sit between the safe margins: 0 is the left or top one, 1 the right or bottom one
export const CaptionPlace = z.object({ x: z.number().min(0).max(1), y: z.number().min(0).max(1) });

// one for all captions, so a film reads as one voice
export const CaptionStyle = z.object({
  look: CaptionLook.default("plain").describe(
    "big is capitals half as large again; one-word shows only the word being said; highlight moves a box along with it",
  ),
  font: z.string().default("Geist"),
  weight: z.number().int().min(100).max(900).default(700),
  size: z.number().min(4).max(2000).default(60).describe("px at the project's size"),
  color: Color.default("#ffffff"),
  box: Color.default("#000000b3").describe("behind the line when boxed"),
  accent: Color.default("#ffd400").describe("behind the word being said when highlight"),
  x: CaptionPlace.shape.x.default(0.5),
  y: CaptionPlace.shape.y.default(1),
  margin: z
    .number()
    .min(0)
    .max(0.4)
    .default(0.08)
    .describe("part of the frame kept clear on every side"),
});

export type Word = z.infer<typeof Word>;
export type CaptionLook = z.infer<typeof CaptionLook>;
export type CaptionStyle = z.infer<typeof CaptionStyle>;

export const CAPTIONS_ID = "captions";

// large enough to read on a phone, and clear of the buttons apps draw over an upright film
export function usualStyle({ w, h }: { w: number; h: number }) {
  const tall = h > w;
  return CaptionStyle.parse({
    size: Math.round(Math.min(w, h) * (tall ? 0.075 : 0.06)),
    y: tall ? 0.8 : 1,
  });
}
