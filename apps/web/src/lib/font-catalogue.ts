import { clearTextLayouts, setFontFallbacks } from "@arture/engine";
import { broughtFaces, broughtFile, type Face, likeOf } from "./brought-fonts";
import { CANVAS_FACES } from "./canvas-fonts";
import { FALLBACK_FAMILIES, INDIC, SCRIPT_FALLBACK, SCRIPTS, scriptsIn } from "./indic-fonts";

export type FontCategory = "Sans" | "Serif" | "Display" | "Script" | "Mono" | "World";
export type CatalogueFont = {
  family: string;
  cat: FontCategory;
  weight: number;
  faces: readonly Face[];
  // the indian script it writes and a word in it, shown in the picker
  note?: string;
  sample?: string;
};

const v = (family: string, cat: FontCategory, slug: string, weight = 400): CatalogueFont => ({
  family,
  cat,
  weight,
  faces: [[`cat-${slug}`, "100 900"]],
});
const s = (family: string, cat: FontCategory, slug: string, weights: number[]): CatalogueFont => ({
  family,
  cat,
  weight: weights[0]!,
  faces: weights.map((w) => [`cat-${slug}-${w}`, String(w)] as const),
});
// regular and bold, both also slanted
const four = (family: string, cat: FontCategory, slug: string): CatalogueFont => ({
  family,
  cat,
  weight: 400,
  faces: ["400", "700"].flatMap((w): Face[] => [
    [`cat-${slug}-${w}`, w],
    [`cat-${slug}-${w}-italic`, w, "italic"],
  ]),
});

// open licence families (OFL, one Apache 2.0) from Fontsource, latin only, fetched when first used
export const CATALOGUE: readonly CatalogueFont[] = [
  v("Inter", "Sans", "inter"),
  v("Manrope", "Sans", "manrope", 500),
  v("DM Sans", "Sans", "dm-sans"),
  v("Space Grotesk", "Sans", "space-grotesk", 500),
  v("Outfit", "Sans", "outfit"),
  v("Plus Jakarta Sans", "Sans", "plus-jakarta-sans", 500),
  v("Work Sans", "Sans", "work-sans"),
  v("Archivo", "Sans", "archivo", 500),
  v("Figtree", "Sans", "figtree"),
  v("Playfair Display", "Serif", "playfair-display"),
  s("DM Serif Display", "Serif", "dm-serif-display", [400]),
  v("Lora", "Serif", "lora"),
  v("Cormorant Garamond", "Serif", "cormorant-garamond", 500),
  v("Newsreader", "Serif", "newsreader"),
  v("EB Garamond", "Serif", "eb-garamond"),
  s("Libre Baskerville", "Serif", "libre-baskerville", [400, 700]),
  s("Bebas Neue", "Display", "bebas-neue", [400]),
  s("Archivo Black", "Display", "archivo-black", [400]),
  v("Unbounded", "Display", "unbounded", 600),
  s("Abril Fatface", "Display", "abril-fatface", [400]),
  v("Big Shoulders Display", "Display", "big-shoulders-display", 800),
  v("Caveat", "Script", "caveat", 500),
  s("Pacifico", "Script", "pacifico", [400]),
  v("Dancing Script", "Script", "dancing-script", 500),
  s("Permanent Marker", "Script", "permanent-marker", [400]),
  s("Shadows Into Light", "Script", "shadows-into-light", [400]),
  s("Space Mono", "Mono", "space-mono", [400, 700]),
  s("IBM Plex Mono", "Mono", "ibm-plex-mono", [400, 600]),
  ...INDIC.map((f) => ({
    family: f.family,
    cat: "World" as const,
    weight: /^\d+$/.test(f.weights) ? Number(f.weights) : f.role === "display" ? 600 : 500,
    note: SCRIPTS[f.script].label,
    sample: SCRIPTS[f.script].sample,
    faces: f.faces.map((x) => [x.file, f.weights, "normal", x.range] as const),
  })),
];

// as wide as arial, times and courier letter by letter, for files written in those. the agent does
// not hear of them, since nothing new is designed with them
export const OFFICE: readonly CatalogueFont[] = [
  four("Arimo", "Sans", "arimo"),
  four("Tinos", "Serif", "tinos"),
  four("Cousine", "Mono", "cousine"),
];
const inCatalogue = (family: string) => [...CATALOGUE, ...OFFICE].find((x) => x.family === family);

const loads = new Map<string, Promise<boolean>>();
const listeners = new Set<() => void>();
const faces = new Map<string, FontFace>();

const addressOf = (file: string) => (file.startsWith("blob:") ? file : `/fonts/${file}.woff2`);

const facesOf = (family: string): readonly Face[] => {
  const brought = broughtFaces(family, facesOf);
  if (brought) return brought;
  const own = CANVAS_FACES.filter((f) => f.family === family);
  return own.length
    ? own.map((f) => [f.file, f.weight, f.style] as const)
    : (inCatalogue(family)?.faces ?? []);
};
// the interface is set in the same geist file (app/theme-fonts.ts), so it is not fetched twice
const cssGeist = () => [...document.fonts].find((f) => f.family.replace(/["']/g, "") === "Geist");

// one FontFace per file, added unloaded so dom text can pull it in too; load() fetches it
export function fontFace(
  family: string,
  file: string,
  weight: string,
  style = "normal",
  range?: string,
) {
  const key = `${family}/${file}`;
  let f = faces.get(key) ?? (family === "Geist" ? cssGeist() : undefined);
  // a face that failed stays failed; trying again takes a new one
  if (f?.status === "error") {
    document.fonts.delete(f);
    f = undefined;
  }
  if (!f) {
    f = new FontFace(family, `url(${addressOf(file)})`, {
      weight,
      style,
      ...(range ? { unicodeRange: range } : {}),
    });
    document.fonts.add(f);
  }
  faces.set(key, f);
  return f;
}

function loaded() {
  clearTextLayouts();
  for (const l of listeners) l();
}

// loads what draws the characters a run's own font lacks, so canvas and export agree: geist, and
// the fallback face of every indian script in the texts
export function ensureScripts(texts: Iterable<string>) {
  const text = [...texts].join("");
  if (!text) return Promise.resolve(true);
  const pending = scriptsIn(text)
    .map((s) => {
      const f = SCRIPT_FALLBACK[s];
      return fontFace(f.family, f.file, "100 800", "normal", f.range);
    })
    .filter((f) => f.status !== "loaded");
  return Promise.all([ensureFont("Geist"), load(pending)]).then((ok) => ok.every(Boolean));
}

const load = (files: FontFace[]) =>
  Promise.all(files.map((f) => f.load())).then(
    () => {
      if (files.length) loaded();
      return true;
    },
    () => false,
  );

// makes a family usable by dom text without fetching it; the browser pulls only the ranges it draws
export function registerFont(family: string) {
  for (const [file, weight, style, range] of facesOf(family))
    fontFace(family, file, weight, style, range);
}

// resolves true once every face of the family is here; unknown families are left to the browser
export function ensureFont(family: string) {
  let hit = loads.get(family);
  if (!hit) {
    hit = load(
      facesOf(family).map(([file, weight, style, range]) =>
        fontFace(family, file, weight, style, range),
      ),
    ).then((ok) => {
      if (!ok) loads.delete(family);
      return ok;
    });
    loads.set(family, hit);
  }
  return hit;
}

const BUILT_IN = [...new Set(CANVAS_FACES.map((f) => f.family))];
export const loadCanvasFonts = () =>
  Promise.all(BUILT_IN.map(ensureFont)).then((ok) => ok.every(Boolean));

setFontFallbacks(FALLBACK_FAMILIES);
if (typeof document !== "undefined") {
  // a face nobody waited for is fetched by the text that needs it, which is then drawn again
  for (const f of BUILT_IN) if (f !== "Geist") registerFont(f);
  document.fonts.addEventListener("loadingdone", loaded);
}

export function onFontLoad(l: () => void) {
  listeners.add(l);
  return () => {
    listeners.delete(l);
  };
}

export type FontFile = { url: string; weight: string; italic: boolean; range?: string };
export type FallbackFile = FontFile & { family: string };

// the woff2 files that draw a family at a weight (several when split by unicode range);
// a weight like "100 900" is a variable file
export function fontFiles(family: string, weight: number, italic = false): FontFile[] {
  const like = likeOf(family);
  if (like) {
    const file = broughtFile(family, weight >= 600, italic);
    return [...(file ? [file] : []), ...fontFiles(like.family, weight, italic)];
  }
  const own = CANVAS_FACES.filter((f) => f.family === family);
  if (own.length) {
    const styled = own.filter((f) => (f.style === "italic") === italic);
    const pool = styled.length ? styled : own;
    const f = pool.find((x) => covers(x.weight, weight)) ?? pool[0]!;
    return [{ url: `/fonts/${f.file}.woff2`, weight: f.weight, italic: f.style === "italic" }];
  }
  const c = inCatalogue(family);
  if (!c) return [];
  const ranged = c.faces.filter((f) => f[3]);
  const styled = c.faces.filter((f) => (f[2] === "italic") === italic);
  const pool = styled.length ? styled : c.faces;
  const picked = ranged.length
    ? ranged
    : [pool.find(([, w]) => w.includes(" ")) ?? nearest(pool, weight)];
  return picked.flatMap((f) =>
    f
      ? [
          {
            url: `/fonts/${f[0]}.woff2`,
            weight: f[1],
            italic: f[2] === "italic",
            ...(f[3] ? { range: f[3] } : {}),
          },
        ]
      : [],
  );
}

// files tried after a run's own font for the scripts in its text, ending with the rupee carrier
export function fallbackFiles(text: string): FallbackFile[] {
  const out: FallbackFile[] = scriptsIn(text).map((s) => {
    const f = SCRIPT_FALLBACK[s];
    const url = `/fonts/${f.file}.woff2`;
    return { family: f.family, url, weight: "100 800", italic: false, range: f.range };
  });
  return [...out, ...fontFiles("Geist", 400).map((f) => ({ ...f, family: "Geist" }))];
}

function covers(range: string, w: number) {
  const [lo = 0, hi = lo] = range.split(" ").map(Number);
  return w >= lo && w <= hi;
}

function nearest(faces: readonly Face[], weight: number) {
  return [...faces].sort(
    (a, b) => Math.abs(Number(a[1]) - weight) - Math.abs(Number(b[1]) - weight),
  )[0];
}
