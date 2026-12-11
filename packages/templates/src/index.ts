import type { OpBatch } from "@arture/schema";
import { BOLD } from "./bold";
import { INDIA_CIVIC } from "./india-civic";
import { INDIA_ELECTION } from "./india-election";
import { INDIA_FOOD } from "./india-food";
import { INDIA_MENUS } from "./india-menus";
import { kit } from "./kit";
import { POSTS } from "./posts";
import { QUIET } from "./quiet";
import { TALL } from "./tall";
import type { Look, Template } from "./types";
import { WIDE } from "./wide";

export { CATEGORIES, type Category, inCategory } from "./categories";
export * from "./design";
export { FONTS, SANS, SERIF } from "./kit";
export { type Format, LOOKS, type Look, type Template, type TemplateDef } from "./types";

const ALL = [
  ...INDIA_FOOD,
  ...INDIA_MENUS,
  ...INDIA_CIVIC,
  ...INDIA_ELECTION,
  ...POSTS,
  ...TALL,
  ...WIDE,
  ...BOLD,
  ...QUIET,
];
// mixed so neighbours in a rail never share a look
const ORDER: [string, Look][] = [
  ["diwali-dhamaka", "traditional"],
  ["night-shift", "bold"],
  ["tiffin-menu", "traditional"],
  ["open-studio", "editorial"],
  ["ward-banner-telugu", "civic"],
  ["aaj-ki-thali", "traditional"],
  ["version-two", "bold"],
  ["onam-offer", "traditional"],
  ["ganeshotsav-marathi", "traditional"],
  ["slow-mornings", "minimal"],
  ["voter-awareness-kannada", "civic"],
  ["type-workshop", "bold"],
  ["sharodiya-bengali", "traditional"],
  ["talk-title", "bold"],
  ["biryani-menu-telugu", "traditional"],
  ["ward-banner-malayalam", "civic"],
  ["festival-of-sweets", "editorial"],
  ["ward-banner-tamil", "civic"],
  ["quote-card", "minimal"],
  ["weekend-sale", "bold"],
  ["jan-sabha-hindi", "civic"],
  ["fafda-jalebi-gujarati", "playful"],
  ["form-follows", "minimal"],
  ["podcast-episode", "minimal"],
  ["metrics-slide", "corporate"],
  ["mumbai-launch", "editorial"],
  ["ward-banner-kannada", "civic"],
  ["dhaba-menu-punjabi", "traditional"],
  ["flash-sale", "bold"],
  ["new-season-drop", "editorial"],
  ["event-agenda", "corporate"],
  ["summer-menu", "editorial"],
  ["quarterly-review", "corporate"],
  ["hiring-banner", "corporate"],
  ["newsletter-header", "editorial"],
];
export const TEMPLATES: readonly Template[] = ORDER.map(([slug, look]) => ({
  ...ALL.find((t) => t.slug === slug)!,
  look,
}));

export function getTemplate(slug: string) {
  return TEMPLATES.find((t) => t.slug === slug);
}

// the ops that draw a template onto an existing page of its size
export function templateBatch(t: Template, pageId: string): OpBatch {
  const k = kit(pageId);
  t.draw(k);
  return { label: `Template: ${t.title}`, ops: k.ops };
}
