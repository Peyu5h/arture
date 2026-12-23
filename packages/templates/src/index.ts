import type { OpBatch } from "@arture/schema";
import { BOLD } from "./bold";
import { CARDS } from "./cards";
import { CELEBRATE } from "./celebrate";
import { CREATOR } from "./creator";
import { INDIA_CIVIC } from "./india-civic";
import { INDIA_ELECTION } from "./india-election";
import { INDIA_FOOD } from "./india-food";
import { INDIA_MENUS } from "./india-menus";
import { kit } from "./kit";
import { POSTS } from "./posts";
import { PRINT } from "./print";
import { QUIET } from "./quiet";
import { SCREENS } from "./screens";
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
  ...SCREENS,
  ...PRINT,
  ...CARDS,
];
// mixed so neighbours in a rail never share a look
const ORDER: [string, Look][] = [
  // general designs first; festival and indic-script designs follow
  ["open-studio", "editorial"],
  ["night-shift", "bold"],
  ["architect-card", "minimal"],
  ["festival-of-sweets", "editorial"],
  ["metrics-slide", "corporate"],
  ["version-two", "bold"],
  ["slow-mornings", "minimal"],
  ["mumbai-launch", "editorial"],
  ["event-agenda", "corporate"],
  ["type-workshop", "bold"],
  ["advocate-card", "corporate"],
  ["quote-card", "minimal"],
  ["new-season-drop", "editorial"],
  ["talk-title", "bold"],
  ["designer-profile-cover", "editorial"],
  ["quarterly-review", "corporate"],
  ["form-follows", "minimal"],
  ["short-film-festival", "retro"],
  ["birthday-invite", "playful"],
  ["weekend-sale", "bold"],
  ["study-timetable-thumbnail", "minimal"],
  ["summer-menu", "editorial"],
  ["hiring-banner", "corporate"],
  ["flash-sale", "bold"],
  ["bakery-cover", "playful"],
  ["podcast-episode", "minimal"],
  ["newsletter-header", "editorial"],
  ["eid-mubarak", "luxury"],
  ["coaching-admissions", "corporate"],
  ["records-fair", "retro"],
  ["diwali-dhamaka", "traditional"],
  ["ward-banner-telugu", "civic"],
  ["griha-pravesh-invite", "traditional"],
  ["voter-awareness-kannada", "civic"],
  ["tiffin-menu", "traditional"],
  ["blood-donation-camp", "civic"],
  ["aaj-ki-thali", "traditional"],
  ["holi-hai", "playful"],
  ["onam-offer", "traditional"],
  ["ward-banner-malayalam", "civic"],
  ["ganeshotsav-marathi", "traditional"],
  ["poha-recipe-thumbnail", "playful"],
  ["pongal-greeting", "traditional"],
  ["ward-banner-tamil", "civic"],
  ["match-analysis-thumbnail", "bold"],
  ["sharodiya-bengali", "traditional"],
  ["jan-sabha-hindi", "civic"],
  ["fafda-jalebi-gujarati", "playful"],
  ["wedding-invite", "luxury"],
  ["garba-night-story", "bold"],
  ["biryani-menu-telugu", "traditional"],
  ["health-camp-malayalam", "civic"],
  ["chai-cafe-card", "playful"],
  ["kavi-sammelan", "retro"],
  ["carnatic-evening", "editorial"],
  ["engagement-invite", "luxury"],
  ["ward-banner-kannada", "civic"],
  ["dhaba-menu-punjabi", "traditional"],
  ["chai-tapri", "playful"],
  ["budget-setup-thumbnail", "bold"],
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
