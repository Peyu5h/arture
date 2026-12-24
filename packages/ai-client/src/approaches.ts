import { z } from "zod";
import { FACES } from "./faces";

// what one of the designers sets out to make. a director writes three for each brief, far enough
// apart that a person would hesitate between them
export const Direction = z.object({
  name: z.string().describe("1 to 3 plain words, how the client would point at it"),
  idea: z.string().describe("one sentence of at most 18 words: what one sees"),
  hero: z.enum(["type", "photo", "drawn"]).describe("what carries it"),
  layout: z
    .string()
    .describe("at most 35 words: where the hero is and how big, where the title and facts go"),
  // none when the designer chooses
  colours: z
    .array(z.string().regex(/^#[0-9a-fA-F]{6}$/))
    .describe("3 as #rrggbb: the ground, the ink, one accent"),
  face: z.enum(FACES.map((f) => f.family)).describe("the typeface of the title"),
  photo: z.string().describe("2 to 6 words to search a photo by; empty unless hero is photo"),
});
export type Direction = z.infer<typeof Direction>;

export const Directions = z.object({
  w: z.number().int(),
  h: z.number().int(),
  directions: z.array(Direction),
});

// two sets that suit most briefs, for when the director does not answer
const HOUSE: Omit<Direction, "colours" | "photo">[] = [
  {
    name: "Giant words",
    hero: "type",
    idea: "The title itself, as big as the page allows.",
    layout:
      "Title over most of the page, each line fit to the full width, so their sizes differ; facts small in the gap it leaves.",
    face: "Anton",
  },
  {
    name: "One photo",
    hero: "photo",
    idea: "One striking photo to every edge, with the title inside it.",
    layout:
      "Photo full bleed, its subject off centre; title large in the quiet part, facts at the foot.",
    face: "Instrument Serif",
  },
  {
    name: "Drawn by hand",
    hero: "drawn",
    idea: "One bold drawn picture that could only belong to this.",
    layout:
      "Drawing over two thirds of the page, off one side; title in the open space, facts beside it.",
    face: "Fraunces",
  },
  {
    name: "Cut out",
    hero: "photo",
    idea: "The subject, cut out and huge, on one flat colour.",
    layout:
      "Subject four fifths of the page tall, in front of the title and crossing it; facts up one side.",
    face: "Archivo Black",
  },
  {
    name: "One letter",
    hero: "type",
    idea: "One letter or number of the brief fills the page.",
    layout:
      "The character as tall as the page allows, off centre; title and facts in one small block beside it.",
    face: "Syne",
  },
  {
    name: "Quiet page",
    hero: "drawn",
    idea: "One small, precise drawing in a wide empty field.",
    layout:
      "Drawing a quarter of the page, above the middle; title beneath it at a calm size, facts at the foot.",
    face: "Cormorant Garamond",
  },
];

// the next three of ours, passing over what the person has seen
export function houseDirections(seen: readonly string[] = []): Direction[] {
  const fresh = HOUSE.filter((d) => !seen.some((s) => s.startsWith(d.name)));
  return [...fresh, ...HOUSE].slice(0, 3).map((d) => ({ ...d, colours: [], photo: "" }));
}
