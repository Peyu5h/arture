import { z } from "zod";
import { Hex } from "./brand";

// inputs of the agent's browser-run tools; the agent worker and the web app both parse them
export const FindElements = z.object({
  query: z.string().min(1).describe("What to look for, in plain words: diya, price badge, frame"),
  limit: z.number().int().min(1).max(20).optional(),
});

export const AddElement = z.object({
  name: z.string().describe("A shape name from find_elements"),
  x: z.number(),
  y: z.number(),
  w: z.number().positive(),
  h: z.number().positive(),
  color: z.string().regex(/^#[0-9a-fA-F]{6}$/),
  opacity: z.number().min(0).max(1).optional(),
  rotation: z.number().optional(),
});

export const DesignKitInput = z.object({
  query: z.string().describe("Mood, occasion or audience: diwali sweets, calm wellness"),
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
  id: z.string().describe("A font pairing id from design_kit"),
});

export const ApplyPalette = z.object({
  id: z.string().optional().describe("A palette id from design_kit"),
  colors: z
    .array(Hex)
    .min(1)
    .max(5)
    .optional()
    .describe("Or the user's own brand colours, main one first"),
});
