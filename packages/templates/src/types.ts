import type { Kit } from "./kit";

// ids match the web app's size presets so a template opens at the right format
export type Format = "square" | "portrait" | "story" | "slides" | "a4" | "banner";

export interface Template {
  slug: string;
  title: string;
  format: Format;
  w: number;
  h: number;
  background: string;
  tags: readonly string[];
  draw: (k: Kit) => void;
}
