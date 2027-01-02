import { z } from "zod";
import { Hex } from "./brand";
import type { Node } from "./node";

// inputs of the agent's browser-run tools; the agent worker and the web app both parse them
export const FindElements = z.object({
  query: z.string().min(1).describe("What to look for, in plain words: diya, price badge, frame"),
  limit: z.number().int().min(1).max(20).optional(),
});

const Size = z.number().refine((v) => v > 0, "a size is above 0");
export const AddElement = z.object({
  name: z.string(),
  x: z.number(),
  y: z.number(),
  w: Size,
  h: Size,
  color: z.string().regex(/^#[0-9a-fA-F]{6}$/),
  opacity: z.number().min(0).max(1).optional(),
  rotation: z.number().optional(),
});

export const DesignKitInput = z.object({
  query: z.string().describe("Mood or occasion: calm wellness"),
  script: z
    .enum([
      "latin",
      "devanagari",
      "tamil",
      "telugu",
      "kannada",
      "malayalam",
      "bengali",
      "gujarati",
      "gurmukhi",
    ])
    .optional(),
});

export const ApplyFonts = z.object({
  id: z.string(),
});

export const ApplyPalette = z.object({
  id: z.string().optional(),
  colors: z
    .array(Hex)
    .min(1)
    .max(5)
    .optional()
    .describe("Or the user's own brand colours, main one first"),
});

// edits a photo service makes: cut out the subject, erase a thing by name, grow past the edges
// to a shape, or clean up light and noise
export const PHOTO_EDITS = ["cutout", "erase", "expand", "enhance"] as const;
export const PHOTO_RATIOS = ["1:1", "4:5", "9:16", "16:9", "3:4", "4:3"] as const;
// other words for the same edits, the background first since "remove background" is a cut-out
const EDIT_WORDS: [RegExp, (typeof PHOTO_EDITS)[number]][] = [
  [/cut|background|bg/i, "cutout"],
  [/eras|remov|delet/i, "erase"],
  [/expan|exten|paint|uncrop/i, "expand"],
  [/enhanc|improv|sharp|quality|restor/i, "enhance"],
];
const editNamed = (v: unknown) =>
  EDIT_WORDS.find(([word]) => typeof v === "string" && word.test(v))?.[1] ?? v;
const ratioNamed = (v: unknown) => (typeof v === "string" ? v.replace(/\s*[x/]\s*/, ":") : v);
export const PhotoEdit = z.object({
  edit: z.preprocess(editNamed, z.enum(PHOTO_EDITS)),
  what: z.string().max(60).optional(),
  ratio: z.preprocess(ratioNamed, z.enum(PHOTO_RATIOS)).optional(),
});
export type PhotoEdit = z.infer<typeof PhotoEdit>;
export const EditPhoto = z.object({ id: z.string(), ...PhotoEdit.shape });
// the step in a photo's address that leaves only its subject. a layer is a cut-out for as long as
// it shows such a photo, so replacing or undoing needs nothing cleared
export const CUTOUT = "e_background_removal";
// pictures that have been only their subject from the start
const CUT = /^\/(templates\/cut|assets\/library\/pictures\/solid)\//;
export const isCutout = (n: Node) =>
  n.type === "image" && (n.asset.includes(CUTOUT) || CUT.test(n.asset));
