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
import type { Template } from "./types";
import { WIDE } from "./wide";

export { CATEGORIES, type Category, inCategory } from "./categories";
export { FONTS, SANS, SERIF } from "./kit";
export type { Format, Template } from "./types";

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
const ORDER = [
  "diwali-dhamaka",
  "night-shift",
  "tiffin-menu",
  "open-studio",
  "ward-banner-telugu",
  "aaj-ki-thali",
  "version-two",
  "onam-offer",
  "ganeshotsav-marathi",
  "slow-mornings",
  "voter-awareness-kannada",
  "type-workshop",
  "sharodiya-bengali",
  "talk-title",
  "biryani-menu-telugu",
  "ward-banner-malayalam",
  "festival-of-sweets",
  "ward-banner-tamil",
  "quote-card",
  "weekend-sale",
  "jan-sabha-hindi",
  "fafda-jalebi-gujarati",
  "form-follows",
  "podcast-episode",
  "metrics-slide",
  "mumbai-launch",
  "ward-banner-kannada",
  "dhaba-menu-punjabi",
  "flash-sale",
  "new-season-drop",
  "event-agenda",
  "summer-menu",
  "quarterly-review",
  "hiring-banner",
  "newsletter-header",
];
export const TEMPLATES: readonly Template[] = ORDER.map(
  (slug) => ALL.find((t) => t.slug === slug)!,
);

export function getTemplate(slug: string) {
  return TEMPLATES.find((t) => t.slug === slug);
}

// the ops that draw a template onto an existing page of its size
export function templateBatch(t: Template, pageId: string): OpBatch {
  const k = kit(pageId);
  t.draw(k);
  return { label: `Template: ${t.title}`, ops: k.ops };
}
