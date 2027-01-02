import type { Template } from "./types";

// rail filters, matched on format and tags so a template can sit in more than one
export const CATEGORIES = {
  Posters: ["poster"],
  Slides: ["slides"],
  Music: ["music"],
  Festivals: ["festive"],
  Birthdays: ["birthday"],
  "Bad on purpose": ["joke"],
  Food: ["food", "menu", "cafe"],
  Elections: ["election"],
  Events: ["event", "invitation", "wedding"],
  Sales: ["sale", "offer"],
  Business: ["business", "report", "hiring", "launch", "talk"],
} as const;
export type Category = keyof typeof CATEGORIES;

type Sorted = Pick<Template, "format" | "tags">;
export const isAny = (t: Sorted, kinds: readonly string[]) =>
  kinds.some((k) => t.format === k || t.tags.includes(k));
export const inCategory = (t: Sorted, c: Category) => isAny(t, CATEGORIES[c]);
