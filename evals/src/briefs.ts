import { applyOps, type Engine } from "@arture/engine";
import { drawing, getTemplate } from "@arture/templates";

export type Brief = {
  id: string;
  prompt: string;
  page: { w: number; h: number; bg: string };
  // patterns the finished design's text must contain
  expect?: RegExp[];
  // starts from a template, optionally broken on purpose, instead of an empty page
  setup?: (engine: Engine, pageId: string) => Promise<void>;
  // an outcome text patterns cannot see; returns what is wrong, or null
  verify?: (engine: Engine, pageId: string) => string | null;
};

const named = (engine: Engine, pageId: string, name: string) =>
  engine.store
    .childIds(pageId)
    .map((id) => engine.store.get(id)!)
    .find((n) => n.name === name);

function hue(hex: string) {
  const [r, g, b] = [1, 3, 5].map((i) => Number.parseInt(hex.slice(i, i + 2), 16) / 255) as [
    number,
    number,
    number,
  ];
  const max = Math.max(r, g, b);
  const d = max - Math.min(r, g, b);
  if (!d) return -1;
  const h = max === r ? ((g - b) / d) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return (h * 60 + 360) % 360;
}

const V2 = { page: pageOf("version-two"), setup: fromTemplate("version-two") };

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
  return { w: t.w, h: t.h, bg: t.background ?? "#ffffff" };
}

function fromTemplate(slug: string, breakIt?: (engine: Engine, ids: string[]) => void) {
  return async (engine: Engine, pageId: string) => {
    const t = getTemplate(slug);
    if (!t) throw new Error(`no template ${slug}`);
    (await drawing(t))(engine, pageId);
    breakIt?.(engine, engine.store.descendants(pageId));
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
    id: "jazz-poster",
    prompt: "A poster for a jazz night at The Lantern Hall, Friday 14 March, 9 pm, tickets $15.",
    page: PORTRAIT,
    expect: [/jazz/i, /\$\s?15/, /9/],
  },
  {
    id: "launch-banner",
    prompt:
      "A web banner for the launch of Quillby, a note-taking app: 'Write less, remember more.' Get it at example.com/quillby.",
    page: BANNER,
    expect: [/Quillby/, /remember more/i],
  },
  {
    id: "summit-slide",
    prompt:
      "Title slide for the talk 'Designing for slow networks' by Sam Ortiz, Frontend Summit, May 2027.",
    page: SLIDES,
    expect: [/slow networks/i, /Sam Ortiz/],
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
  // the everyday small edits, on a neutral template: each should be one apply_ops
  {
    id: "edit-text",
    prompt: 'Change the headline to "Built for speed."',
    ...V2,
    expect: [/Built for speed/],
  },
  {
    id: "recolour",
    prompt: "Make the button green.",
    ...V2,
    verify: (e, p) => {
      const n = named(e, p, "Chip");
      const f = n && "fills" in n ? n.fills[0] : undefined;
      const h = f?.t === "solid" ? hue(f.color) : -1;
      return h >= 80 && h <= 170 ? null : `button fill hue ${h}`;
    },
  },
  {
    id: "add-star",
    prompt: "Add a small star badge in the top right corner.",
    ...V2,
    verify: (e, p) => {
      const page = e.store.get(p)!;
      const added = e.store
        .childIds(p)
        .map((id) => e.store.get(id)!)
        .filter((n) => n.id.startsWith("ev") && n.x > page.w / 2 && n.y < page.h / 3);
      return added.length ? null : "nothing new in the top right";
    },
  },
  {
    id: "smaller-headline",
    prompt: "Make the headline about half its size.",
    ...V2,
    verify: (e, p) => {
      const n = named(e, p, "Headline");
      const size = n?.type === "text" ? Math.max(...n.runs.map((r) => r.size)) : 0;
      return size > 0 && size <= 90 ? null : `headline size ${size}`;
    },
  },
  {
    id: "remove-line",
    prompt: 'Remove the "2x render speed" line.',
    ...V2,
    verify: (e, p) => {
      const left = e.store
        .childIds(p)
        .map((id) => e.store.get(id)!)
        .some((n) => n.type === "text" && n.runs.some((r) => r.text.includes("2x render speed")));
      return left ? "the line is still there" : null;
    },
  },
];
