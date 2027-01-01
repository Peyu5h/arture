// one file for each weight, the same one on the screen and in the pdf, so both break lines alike.
// word names what most computers have instead
const face = (weight: number, word: string) => ({ weight, word });
export const FONTS = {
  "garamond-400": face(400, "Garamond"),
  "garamond-600": face(700, "Garamond"),
  "newsreader-400": face(400, "Georgia"),
  "newsreader-600": face(700, "Georgia"),
  "fraunces-400": face(400, "Georgia"),
  "fraunces-italic-400": face(400, "Georgia"),
  "lora-400": face(400, "Cambria"),
  "lora-600": face(700, "Cambria"),
  "inter-400": face(400, "Arial"),
  "inter-600": face(700, "Arial"),
  "geist-400": face(400, "Arial"),
  "geist-600": face(700, "Arial"),
  "manrope-400": face(400, "Calibri"),
  "manrope-700": face(700, "Calibri"),
  "dm-sans-400": face(400, "Calibri"),
  "dm-sans-600": face(700, "Calibri"),
  "work-sans-400": face(400, "Calibri"),
  "work-sans-600": face(700, "Calibri"),
  "archivo-800": face(700, "Arial"),
  "plex-mono-400": face(400, "Consolas"),
} as const;
export type FontId = keyof typeof FONTS;
export const fontFile = (id: FontId) => `/fonts/resume/${id}.ttf`;
export const fontName = (id: FontId) => `resume ${id}`;
