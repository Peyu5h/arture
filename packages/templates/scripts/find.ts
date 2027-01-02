import { fileURLToPath } from "node:url";
import { mainColours } from "@arture/assets/colour";
import { Engine } from "@arture/engine";
import { build, words } from "@arture/search";
import sharp from "sharp";
import { drawing, TEMPLATES, type Template } from "../src";
import { ABOUT } from "../src/find/about";
import { SYNONYMS } from "../src/find/synonyms";

const THUMBS = fileURLToPath(new URL("../../../apps/web/public/thumbs/", import.meta.url));
const WEIGHTS = {
  title: 8,
  for: 7,
  occasion: 7,
  trade: 6,
  shows: 5,
  tags: 5,
  mood: 4,
  where: 4,
  language: 5,
};
const DESIGN = { look: 5, colour: 6, accents: 3, format: 5, shape: 3, words: 2 };
// the most telling words of a long deck are its largest
const MOST = 24;

// what people call each size
const FORMATS: Record<Template["format"], string[]> = {
  square: ["post", "instagram post", "square"],
  portrait: ["post", "instagram post"],
  story: ["story", "instagram story", "status"],
  slides: ["slides", "presentation", "deck"],
  a4: ["a4", "page", "print"],
  banner: ["banner", "header"],
  thumbnail: ["thumbnail", "youtube thumbnail"],
  poster: ["poster", "print"],
  invite: ["invitation", "card"],
  card: ["business card", "visiting card", "card"],
  cover: ["cover", "header", "banner"],
};
const KINDS: [name: string, is: (t: Template) => boolean][] = [
  ["Post", (t) => t.format === "square" || t.format === "portrait"],
  ["Story", (t) => t.format === "story"],
  ["Poster", (t) => ["poster", "a4"].includes(t.format) || t.tags.includes("poster")],
  ["Slides", (t) => t.format === "slides" && !t.tags.includes("thumbnail")],
  ["Invitation", (t) => t.format === "invite" || t.tags.includes("invitation")],
  ["Menu", (t) => t.tags.includes("menu")],
  ["Banner", (t) => t.format === "banner" || t.format === "cover"],
  ["Thumbnail", (t) => t.tags.includes("thumbnail")],
  ["Business card", (t) => t.format === "card"],
];

const about = new Map(
  ABOUT.trim()
    .split("\n")
    .map((row) => {
      const [slug, ...rest] = row.split("|").map((c) => c.trim());
      return [slug!, rest];
    }),
);

// the words on every page, largest type first
async function written(t: Template) {
  const engine = new Engine();
  const page = engine.addPage(t.w, t.h, t.background);
  (await drawing(t))(engine, page);
  const runs = [...engine.store.all()].flatMap((n) => (n.type === "text" ? n.runs : []));
  runs.sort((a, b) => b.size - a.size);
  const all = runs.flatMap((r) => words(r.text)).filter((w) => /[^\d]/.test(w) && w.length > 1);
  return [...new Set(all)].slice(0, MOST).join(" ");
}

export async function describe(t: Template) {
  const { day = "", where = [], lang = [] } = t.wish ?? {};
  const wish = t.wish ? ["wishes greeting card poster status", day] : [];
  const [purpose = "", occasion = "", trade = "", mood = "", shows = ""] =
    about.get(t.slug) ?? wish;
  const { data, info } = await sharp(`${THUMBS}${t.slug}.webp`)
    .resize(64, 64, { fit: "inside", kernel: "nearest" })
    .raw()
    .toBuffer({ resolveWithObject: true });
  const colours = mainColours(data, info.channels);
  const shape = t.w > t.h * 1.1 ? "wide" : t.h > t.w * 1.1 ? "tall" : "square";
  const kind = KINDS.filter(([, is]) => is(t)).map(([name]) => name);
  const format = t.tags.includes("thumbnail") ? FORMATS.thumbnail : FORMATS[t.format];
  return {
    id: t.slug,
    fields: {
      title: t.title,
      for: purpose,
      occasion,
      trade,
      shows,
      tags: t.tags,
      mood,
      where: [...where],
      language: [...lang],
      look: t.look,
      colour: colours[0] ?? "",
      accents: colours.slice(1),
      format: [...format, ...kind, ...(t.pages ? [`${t.pages} pages`, `${t.pages} slides`] : [])],
      shape,
      words: await written(t),
    },
    facets: {
      kind,
      format: t.format,
      look: t.look,
      colour: colours,
      shape,
      ...(t.wish && { day, country: [...where], language: [...lang] }),
      pages: (t.pages ?? 1) > 1 ? "several" : "one",
    },
  };
}

export async function makeIndex() {
  const docs = [];
  for (const t of TEMPLATES) docs.push(await describe(t));
  return build(docs, { ...WEIGHTS, ...DESIGN }, SYNONYMS);
}
