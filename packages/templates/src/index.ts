import { applyOps, type Engine, type OpError } from "@arture/engine";
import type { Op } from "@arture/schema";
import { BOLD } from "./bold";
import { CARDS } from "./cards";
import { CELEBRATE } from "./celebrate";
import { CREATOR } from "./creator";
import { FESTIVE } from "./festive";
import { INDIA_CIVIC } from "./india-civic";
import { INDIA_ELECTION } from "./india-election";
import { INDIA_FOOD } from "./india-food";
import { INDIA_MENUS } from "./india-menus";
import { kit } from "./kit";
import { MADE } from "./made";
import { POSTS } from "./posts";
import { PRINT } from "./print";
import { QUIET } from "./quiet";
import { SCREENS } from "./screens";
import { TALL } from "./tall";
import type { Look, Template } from "./types";
import { WIDE } from "./wide";

export { CATEGORIES, type Category, inCategory, isAny } from "./categories";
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
  ...MADE,
  ...FESTIVE,
];
// mixed so neighbours in a rail never share a look
const ORDER: [string, Look][] = [
  ["shoe-launch", "bold"],
  ["late-night-jazz", "retro"],
  ["pitch-deck", "corporate"],
  ["magazine-cover", "editorial"],
  ["echo-lake", "retro"],
  ["volcano-lesson", "playful"],
  ["running-shoe-sale", "bold"],
  ["garden-wedding", "luxury"],
  ["investor-deck", "corporate"],
  ["coffee-carousel", "playful"],
  ["building-less", "minimal"],
  ["summer-festival", "retro"],
  ["slow-tide", "editorial"],
  ["bicycle-history", "retro"],
  ["edge-case", "corporate"],
  ["dinosaur-party", "playful"],
  ["pulse", "bold"],
  ["autumn-collection", "luxury"],
  ["brand-proposal", "editorial"],
  ["beach-bonfire", "playful"],
  ["less-noise", "minimal"],
  ["jazz-session", "editorial"],
  ["lighthouse-story", "minimal"],
  ["free-trial-week", "bold"],
  ["retreat-schedule", "editorial"],
  ["turn-it-up", "bold"],
  ["business-review", "corporate"],
  ["spring-glazes", "minimal"],
  ["festival-line-up", "retro"],
  ["orbit", "bold"],
  ["satyanarayan-puja", "traditional"],
  ["diwali-invite", "luxury"],
  ["ganesh-chaturthi", "traditional"],
  ["durga-puja", "editorial"],
  ["garba-invite", "bold"],
  ["eid-invite", "luxury"],
  ["holi-invite", "playful"],
  ["raksha-bandhan", "traditional"],
  ["makar-sankranti", "playful"],
  ["onam-invite", "traditional"],
  ["pongal-invite", "bold"],
  // general designs, then festival and indic-script ones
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

const REFS = new Set(["id", "parentId", "to", "before", "after"]);
// the most a batch takes
const MOST = 60;
type Steps = { start: { steps: { input: { ops?: Op[] } }[] } };

async function opsOf(t: Template) {
  if ("draw" in t) {
    const k = kit("page");
    t.draw(k);
    return k.ops;
  }
  const data = (await t.load()).default as Op[] | Steps;
  return Array.isArray(data) ? data : data.start.steps.flatMap((s) => s.input.ops ?? []);
}

// gets a template ready; what comes back draws it onto an existing page of its size, adds the
// other pages it has, and returns what went wrong
export async function drawing(t: Template) {
  const ops = await opsOf(t);
  return (engine: Engine, pageId: string) => {
    const real = new Map([["page", pageId]]);
    const errors: OpError[] = [];
    for (let i = 0; i < ops.length; i += MOST) {
      const part = JSON.parse(JSON.stringify(ops.slice(i, i + MOST)), (k, v) =>
        REFS.has(k) ? (real.get(v) ?? v) : v,
      );
      const r = applyOps(engine, { label: `Template: ${t.title}`, ops: part });
      for (const [name, id] of Object.entries(r.ids)) real.set(name, id);
      errors.push(...r.errors);
    }
    return errors;
  };
}
