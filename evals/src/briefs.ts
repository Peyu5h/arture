import { applyOps, type Engine } from "@arture/engine";
import { getTemplate, templateBatch } from "@arture/templates";

export type Brief = {
  id: string;
  prompt: string;
  page: { w: number; h: number; bg: string };
  // patterns the finished design's text must contain
  expect?: RegExp[];
  // starts from a template, optionally broken on purpose, instead of an empty page
  setup?: (engine: Engine, pageId: string) => void;
};

const SQUARE = { w: 1080, h: 1080, bg: "#ffffff" };
const PORTRAIT = { w: 1080, h: 1350, bg: "#ffffff" };
const STORY = { w: 1080, h: 1920, bg: "#ffffff" };
const SLIDES = { w: 1920, h: 1080, bg: "#ffffff" };
const A4 = { w: 794, h: 1123, bg: "#ffffff" };
const BANNER = { w: 1500, h: 500, bg: "#ffffff" };

const TAMIL = /[஀-௿]/;
const TELUGU = /[ఀ-౿]/;
const DEVANAGARI = /[ऀ-ॿ]/;

function pageOf(slug: string) {
  const t = getTemplate(slug);
  if (!t) throw new Error(`no template ${slug}`);
  return { w: t.w, h: t.h, bg: t.background };
}

function fromTemplate(slug: string, breakIt?: (engine: Engine, ids: string[]) => void) {
  return (engine: Engine, pageId: string) => {
    const t = getTemplate(slug);
    if (!t) throw new Error(`no template ${slug}`);
    const r = applyOps(engine, templateBatch(t, pageId));
    breakIt?.(engine, Object.values(r.ids));
  };
}

// golden briefs: generation across formats, scripts and occasions, plus edits of existing pages
export const BRIEFS: Brief[] = [
  {
    id: "diwali-sweets",
    prompt:
      "Make a Diwali sale poster for Mithaas, a sweet shop in Indore: 20% off all gift boxes, boxes from ₹499. Hindi headline.",
    page: SQUARE,
    expect: [/₹\s?499/, DEVANAGARI, /20\s?%/],
  },
  {
    id: "tamil-tiffin",
    prompt:
      "A Tamil breakfast menu for Saravana Tiffin Room, Mylapore: idli, dosa, pongal, vada and filter coffee with prices in rupees.",
    page: A4,
    expect: [TAMIL, /₹/],
  },
  {
    id: "yoga-story",
    prompt:
      "Instagram story for a Sunday morning yoga class at Koramangala, Bengaluru. 7 am, ₹300 drop in, book on WhatsApp.",
    page: STORY,
    expect: [/₹\s?300/, /7/],
  },
  {
    id: "talk-title",
    prompt:
      "Title slide for the talk 'Shipping design systems in India' by Neha Rao, BengaluruJS meetup, March 2027.",
    page: SLIDES,
    expect: [/design systems/i, /Neha Rao/],
  },
  {
    id: "wedding-invite",
    prompt:
      "An elegant wedding invitation: Ananya and Kabir, 14 February 2027, Lakeside Bagh, Udaipur. Add शुभ विवाह at the top.",
    page: PORTRAIT,
    expect: [/Ananya/, /Kabir/, DEVANAGARI],
  },
  {
    id: "hiring-banner",
    prompt: "A web banner: we are hiring backend engineers in Pune, apply at example.in/careers.",
    page: BANNER,
    expect: [/hiring/i, /Pune/],
  },
  {
    id: "telugu-ward",
    prompt:
      "A Telugu ward banner for an independent candidate K. Ramesh, ward 14, election symbol a star. Neutral colours.",
    page: BANNER,
    expect: [TELUGU, /14/],
  },
  {
    id: "holi-party",
    prompt: "A playful Holi party poster: Saturday 13 March, terrace party in Pune, entry ₹799.",
    page: SQUARE,
    expect: [/₹\s?799/, /Holi|होली/],
  },
  {
    id: "cafe-menu",
    prompt: "A minimal menu for a specialty coffee bar in Goa with six drinks and prices.",
    page: PORTRAIT,
    expect: [/₹/],
  },
  {
    id: "quote-post",
    prompt: "A quote post: 'Make the obvious thing easy.' Credit it to the Arture team.",
    page: SQUARE,
    expect: [/obvious/i],
  },
  {
    id: "fix-layout",
    prompt: "Fix the layout problems on this page without changing the words.",
    page: pageOf("weekend-sale"),
    setup: fromTemplate("weekend-sale", (engine, ids) => {
      const texts = ids.filter((id) => engine.store.get(id)?.type === "text");
      applyOps(engine, {
        label: "Break",
        ops: [
          { op: "update", id: texts[0]!, props: { x: 6 } },
          { op: "update", id: texts[1]!, props: { y: texts.length > 2 ? 1890 : 1000 } },
        ],
      });
    }),
  },
  {
    id: "add-price",
    prompt: "Add the price ₹199 under the title, in the same style as the rest.",
    page: pageOf("tiffin-menu"),
    setup: fromTemplate("tiffin-menu"),
    expect: [/₹\s?199/],
  },
];
