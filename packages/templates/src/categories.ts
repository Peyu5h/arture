import type { Template } from "./types";

// rail filters, matched on tags so a template can sit in more than one
export const CATEGORIES = {
  Festivals: ["festive"],
  Food: ["food", "menu", "cafe"],
  Elections: ["election"],
  Events: ["event", "invitation", "wedding"],
  Sales: ["sale", "offer"],
  Business: ["business", "report", "hiring", "launch", "talk"],
} as const;
export type Category = keyof typeof CATEGORIES;

export function inCategory(t: Template, c: Category) {
  return CATEGORIES[c].some((tag) => t.tags.includes(tag));
}
