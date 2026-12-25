import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { ART, draw, USES } from "../drawn/index.ts";
import { TONE } from "../src/concept.ts";
import type { Kind, Style } from "../src/types.ts";
import { doodles } from "./doodles.ts";
import { SHADED } from "./shaded.ts";
import { SOLID } from "./solid.ts";

const require = createRequire(import.meta.url);
const read = (file: string) => JSON.parse(readFileSync(require.resolve(file), "utf8"));

export type Icon = { body: string; left?: number; top?: number; width?: number; height?: number };
type Pack = {
  id: string;
  name: string;
  licence: string;
  // who to name beside it, where the licence asks for that
  credit?: string;
  kind: Kind;
  // the style of an icon we keep, null for one we leave out
  pick: (name: string, has: (name: string) => boolean) => Style | null;
  label?: (name: string) => string;
};

const REGION = new Intl.DisplayNames(["en"], { type: "region", fallback: "none" });
const region = (code: string) => (/^[a-z]{2}$/.test(code) ? REGION.of(code.toUpperCase()) : null);

// editor chrome that reads as noise next to drawings: letters, arrows, layout and chart controls
const CHROME =
  /^(.|zero|one|two|three|four|five|six|seven|eight|nine|h-\d)$|^(align|angle|arrows?|at|bars|bezier|border|box-layout|caret|celsius|center|check|chevron|cli|code|columns|copy|crop|cursor|distribute|divide|docs|edit|eject|ellipsis|equals|exclude|fahrenheit|file|flip|font|grid|heading|icons|intersect|italic|layer|layout|line|minus|modulo|object|page|paste|pause|play|plus|record|repeat|replay|seek|signal|sort|spinner|strikethrough|subtract|text|tilde|times|toggle|underline|union|unlink|view|zoom)(-|$)|^(battery|die|hourglass|tachometer|volume|wifi|search)-\d|half/;
// specialist drawings that would surprise someone looking for a hand or a heart
const HEALTH = new Set(
  "Conditions Devices Exercise Medications Nutrition People Places Ppe Specialties Vehicles Zoonoses".split(
    " ",
  ),
);
const INTIMATE =
  /anal|anus|breast|condom|contracep|fetus|gonorr|gynec|penis|pregnan|sex|sperm|vagin/;
const healthCat = new Map(
  Object.entries(
    read("@iconify-json/healthicons/metadata.json").categories as Record<string, string[]>,
  ).flatMap(([c, names]) => names.map((n) => [n, c] as const)),
);

export const SETS: Pack[] = [
  { id: "lucide", name: "Lucide", licence: "ISC", kind: "icon", pick: () => "line" },
  {
    id: "tabler",
    name: "Tabler",
    licence: "MIT",
    kind: "icon",
    pick: (n) => (n.endsWith("-filled") ? "fill" : "line"),
  },
  {
    id: "ph",
    name: "Phosphor",
    licence: "MIT",
    kind: "icon",
    pick: (n) =>
      n.endsWith("-fill") ? "fill" : /-(bold|light|thin|duotone)$/.test(n) ? null : "line",
  },
  {
    id: "mingcute",
    name: "MingCute",
    licence: "Apache-2.0",
    kind: "icon",
    pick: (n) => (n.endsWith("-fill") ? "fill" : n.endsWith("-line") ? "line" : null),
  },
  {
    id: "fluent-emoji-high-contrast",
    name: "Fluent solid",
    licence: "MIT",
    kind: "icon",
    pick: () => "fill",
  },
  {
    id: "healthicons",
    name: "Health",
    licence: "CC0-1.0",
    kind: "icon",
    pick: (n) =>
      /-(negative|24px)$/.test(n) || INTIMATE.test(n) || !HEALTH.has(healthCat.get(n) ?? "")
        ? null
        : n.endsWith("-outline")
          ? "line"
          : "fill",
  },
  {
    id: "fluent-emoji",
    name: "Fluent shaded",
    licence: "MIT",
    kind: "sticker",
    pick: (n) => (SHADED.has(n) ? "color" : null),
  },
  {
    id: "fluent-emoji-flat",
    name: "Fluent stickers",
    licence: "MIT",
    kind: "sticker",
    pick: () => "color",
  },
  {
    id: "circle-flags",
    name: "Circle flags",
    licence: "MIT",
    kind: "sticker",
    pick: (n) => (region(n) ? "color" : null),
    label: (n) =>
      `flag-${region(n)!
        .normalize("NFD")
        .replace(/[^A-Za-z]+/g, "-")
        .toLowerCase()}`,
  },
  {
    id: "arture",
    name: "Arture",
    licence: "MIT",
    kind: "illustration",
    pick: () => "color",
  },
  {
    id: "doodles",
    name: "Open Doodles",
    licence: "CC0-1.0",
    kind: "illustration",
    pick: () => "color",
  },
  {
    id: "game-icons",
    name: "Silhouettes",
    licence: "CC-BY-3.0",
    credit: "game-icons.net",
    kind: "illustration",
    pick: (n) => (SOLID.has(n) ? "fill" : null),
    label: (n) => SOLID.get(n)!.label,
  },
  {
    id: "fluent-color",
    name: "Fluent colour",
    licence: "MIT",
    kind: "illustration",
    // the same drawing ships at several sizes; the largest has the most detail
    pick: (n, has) => {
      const [, base, size] = n.match(/^(.+)-(\d+)$/)!;
      return ["48", "32", "28", "24", "20", "16"].find((s) => has(`${base}-${s}`)) === size
        ? "color"
        : null;
    },
    label: (n) => n.replace(/-\d+$/, ""),
  },
  {
    id: "glyphs-poly",
    name: "Glyphs",
    licence: "MIT",
    kind: "illustration",
    pick: (n) => (CHROME.test(n) ? null : "color"),
  },
  {
    id: "flat-color-icons",
    name: "Flat colour",
    licence: "MIT",
    kind: "illustration",
    pick: () => "color",
  },
];

// two decimals of a 32 unit outline are finer than any screen. a gradient's matrix keeps them all,
// and so do arcs, whose flags run into the next number
const NUMBER = /-?(?:\d+(?:\.\d+)?|\.\d+)(?:e-?\d+)?/g;
const OUTLINE = /(?<= d=")[^"]+/g;
const PIECE = /[b-df-z][^a-df-z]*/gi;
// their inner shadows are cut from a mask with hard edges, which shows as steps round the shape
const HARD = /(?<=0 0 0 )127(?= 0")/g;
export const tidy = (body: string) =>
  body
    .replace(HARD, "1")
    .replace(OUTLINE, (d) =>
      d.replace(PIECE, (p) => p.replace(NUMBER, (v) => ` ${+(+v).toFixed(2)}`)),
    );

// every icon we ship from a set, under the name people see
export function icons(set: Pack) {
  if (set.id === "arture")
    return {
      vb: 1000,
      height: 1000,
      cats: [...USES],
      list: ART.map((art) => {
        const drawn = draw(art);
        const body = "d" in drawn ? `<path d="${drawn.d}"/>` : drawn.body;
        return {
          name: art.name.replaceAll(" ", "-"),
          icon: { body, width: art.w, height: art.h } as Icon,
          style: "d" in drawn ? ("fill" as const) : ("color" as const),
          cat: USES.indexOf(art.use),
        };
      }),
    };
  if (set.id === "doodles")
    return {
      vb: 1024,
      height: 1024,
      cats: [],
      list: doodles().map((d) => ({ ...d, style: "color" as const, cat: undefined })),
    };
  const json = read(`@iconify-json/${set.id}/icons.json`) as {
    icons: Record<string, Icon>;
    width?: number;
    height?: number;
  };
  // only some sets ship categories (fluent emoji: food and drink, animals and nature, ...)
  const { categories = {} } = read(`@iconify-json/${set.id}/metadata.json`) as {
    categories?: Record<string, string[]>;
  };
  const catOf = new Map(
    Object.values(categories).flatMap((names, i) => names.map((n) => [n, i] as const)),
  );
  const has = (n: string) => n in json.icons;
  const vb = json.width ?? 16;
  const list = Object.entries(json.icons)
    .flatMap(([key, icon]) => {
      const style = set.pick(key, has);
      if (!style) return [];
      const drawn = set.id === "fluent-emoji" ? { ...icon, body: tidy(icon.body) } : icon;
      return [{ name: set.label?.(key) ?? key, icon: drawn, style, cat: catOf.get(key) }];
    })
    .sort((a, b) => +TONE.test(a.name) - +TONE.test(b.name) || a.name.localeCompare(b.name));
  return { vb, height: json.height ?? vb, cats: Object.keys(categories), list };
}
