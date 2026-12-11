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

export interface TemplateDef {
  slug: string;
  title: string;
  format: Format;
  w: number;
  h: number;
  background: string;
  tags: readonly string[];
  draw: (k: Kit) => void;
}

export interface Template extends TemplateDef {
  look: Look;
}
