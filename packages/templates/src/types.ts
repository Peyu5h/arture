import type { Kit } from "./kit";

// ids match the web app's size presets so a template opens at the right format
export type Format =
  | "square"
  | "portrait"
  | "story"
  | "slides"
  | "a4"
  | "banner"
  | "thumbnail"
  | "poster"
  | "invite"
  | "card"
  | "cover";

// style families, so the catalogue can be held to variety
export const LOOKS = [
  "editorial",
  "bold",
  "minimal",
  "playful",
  "traditional",
  "corporate",
  "retro",
  "luxury",
  "civic",
] as const;
export type Look = (typeof LOOKS)[number];

interface About {
  slug: string;
  title: string;
  format: Format;
  w: number;
  h: number;
  background?: string;
  tags: readonly string[];
  // a wish for a day: which day, where it is kept and the languages on the page
  wish?: { day: string; where: readonly string[]; lang: readonly string[] };
  // one when left out
  pages?: number;
}
// written as code, or a finished design kept as data (made.ts)
export type TemplateDef = About &
  ({ background: string; draw: (k: Kit) => void } | { load: () => Promise<{ default: unknown }> });
export type Template = TemplateDef & { look: Look };
