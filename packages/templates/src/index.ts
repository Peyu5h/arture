import type { OpBatch } from "@arture/schema";
import { BOLD } from "./bold";
import { CELEBRATE } from "./celebrate";
import { CREATOR } from "./creator";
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
  ...CELEBRATE,
  ...CREATOR,
];
// mixed so neighbours in a rail never share a look
const ORDER: [string, Look][] = [
  ["diwali-dhamaka", "traditional"],
  ["night-shift", "bold"],
  ["wedding-invite", "luxury"],
  ["open-studio", "editorial"],
  ["holi-hai", "playful"],
  ["ward-banner-telugu", "civic"],
  ["kavi-sammelan", "retro"],
  ["tiffin-menu", "traditional"],
  ["version-two", "bold"],
  ["aaj-ki-thali", "traditional"],
  ["voter-awareness-kannada", "civic"],
  ["onam-offer", "traditional"],
  ["type-workshop", "bold"],
  ["festival-of-sweets", "editorial"],
  ["metrics-slide", "corporate"],
  ["ganeshotsav-marathi", "traditional"],
  ["slow-mornings", "minimal"],
  ["talk-title", "bold"],
  ["ward-banner-malayalam", "civic"],
  ["mumbai-launch", "editorial"],
  ["event-agenda", "corporate"],
  ["sharodiya-bengali", "traditional"],
  ["ward-banner-tamil", "civic"],
  ["quote-card", "minimal"],
  ["weekend-sale", "bold"],
  ["new-season-drop", "editorial"],
  ["quarterly-review", "corporate"],
  ["biryani-menu-telugu", "traditional"],
  ["jan-sabha-hindi", "civic"],
  ["fafda-jalebi-gujarati", "playful"],
  ["form-follows", "minimal"],
  ["flash-sale", "bold"],
  ["summer-menu", "editorial"],
  ["hiring-banner", "corporate"],
  ["podcast-episode", "minimal"],
  ["ward-banner-kannada", "civic"],
  ["dhaba-menu-punjabi", "traditional"],
  ["newsletter-header", "editorial"],
  ["eid-mubarak", "luxury"],
  ["chai-tapri", "playful"],
  ["budget-setup-thumbnail", "bold"],
  ["coaching-admissions", "corporate"],
  ["records-fair", "retro"],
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
