import { applyAll, type Engine, hugGroups, type OpError } from "@arture/engine";
import type { Op } from "@arture/schema";
import { BOLD } from "./bold";
import { CARDS } from "./cards";
import { CELEBRATE } from "./celebrate";
import { CREATOR } from "./creator";
import { DAILY } from "./daily";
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
import { wishesOn } from "./wishes";

export { CATEGORIES, type Category, inCategory, isAny } from "./categories";
export * from "./design";
export { FONTS, SANS, SERIF } from "./kit";
export { type Format, LOOKS, type Look, type Template, type TemplateDef } from "./types";
export { wishesOn } from "./wishes";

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
  ["janmashtami", "luxury"],
  ["dussehra-mela", "bold"],
  ["gurpurab", "editorial"],
  ["baisakhi-mela", "playful"],
  ["shubh-vivah", "luxury"],
  ["balloon-birthday", "playful"],
  ["shop-opening", "traditional"],
  ["griha-pravesh", "playful"],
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
  ["tiffin-menu", "traditional"],
  ["voter-awareness-kannada", "civic"],
  ["aaj-ki-thali", "traditional"],
  ["blood-donation-camp", "civic"],
  ["onam-offer", "traditional"],
  ["ward-banner-malayalam", "civic"],
  ["poha-recipe-thumbnail", "playful"],
  ["ward-banner-tamil", "civic"],
  ["match-analysis-thumbnail", "bold"],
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
const curated = ORDER.map(([slug, look]) => ({ ...ALL.find((t) => t.slug === slug)!, look }));
// two of the same look are moved apart where one of the next few can stand between them
function apart(list: Template[]) {
  const left = [...list];
  const out: Template[] = [];
  while (left.length) {
    const other = left.slice(0, 8).findIndex((t) => t.look !== out.at(-1)?.look);
    out.push(...left.splice(Math.max(0, other), 1));
  }
  return out;
}

// all there are, the coming festivals high up: a few of our best, then a page of those
const [OPENING, FESTIVALS, BEST] = [10, 24, 8];
export function templatesOn(today: Date): Template[] {
  const wishes = wishesOn(today);
  return apart([
    ...curated.slice(0, OPENING),
    ...DAILY.slice(0, BEST),
    ...wishes.slice(0, FESTIVALS),
    ...DAILY.slice(BEST),
    ...curated.slice(OPENING),
    ...wishes.slice(FESTIVALS),
  ]);
}
export const TEMPLATES: readonly Template[] = templatesOn(new Date("2027-01-02"));

export function getTemplate(slug: string) {
  return TEMPLATES.find((t) => t.slug === slug);
}

type Steps = { start: { steps: { input: { ops?: Op[] } }[] } };

export async function opsOf(t: Template) {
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
  return (engine: Engine, pageId: string): OpError[] => {
    const label = `Template: ${t.title}`;
    const { errors } = applyAll(engine, { label, ops }, { ids: { page: pageId } });
    return [...errors, ...hug(engine, label)];
  };
}

// the groups of a design just laid, as big as what is in them
export function hug(engine: Engine, label: string) {
  const ops = engine.store.pages().flatMap((p) => hugGroups(engine.store, p.id));
  return ops.length ? applyAll(engine, { label, ops }).errors : [];
}
