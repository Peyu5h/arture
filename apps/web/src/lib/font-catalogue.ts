import { clearTextLayouts, setFontFallbacks } from "@arture/engine";
import { CANVAS_FACES } from "./canvas-fonts";
import { extrasOf, touches } from "./font-extras";
import {
  FALLBACK_FAMILIES,
  INDIC,
  SCRIPT_FALLBACK,
  SCRIPTS,
  type Script,
  scriptsIn,
} from "./indic-fonts";
import { CUT_FONTS, cutsOf, isCut, loadCuts } from "./world-fonts";

export type FontCategory = "Sans" | "Serif" | "Display" | "Script" | "Mono" | "World";
export type Face = readonly [file: string, weight: string, style?: string, range?: string];
export type CatalogueFont = {
  family: string;
  cat: FontCategory;
  weight: number;
  faces: readonly Face[];
  // the script it writes and a word in it, shown in the picker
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

// open licence families (OFL, one Apache 2.0) from Fontsource, fetched when first used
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
  ...CUT_FONTS.map((f) => ({
    family: f.family,
    cat: "World" as const,
    weight: f.weights.includes(" ") ? 700 : Number(f.weights),
    note: SCRIPTS[f.script].label,
    sample: SCRIPTS[f.script].sample,
    faces: [],
  })),
];

const loads = new Map<string, Promise<boolean>>();
const listeners = new Set<() => void>();
const faces = new Map<string, FontFace>();

export const facesOf = (family: string): readonly Face[] => {
  const own = CANVAS_FACES.filter((f) => f.family === family);
  return own.length
    ? own.map((f) => [f.file, f.weight, f.style] as const)
    : (CATALOGUE.find((x) => x.family === family)?.faces ?? []);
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
  let f = faces.get(file) ?? (family === "Geist" ? cssGeist() : undefined);
  // a face that failed stays failed; trying again takes a new one
  if (f?.status === "error") {
    document.fonts.delete(f);
    f = undefined;
  }
  if (!f) {
    f = new FontFace(family, `url(/fonts/${file}.woff2)`, {
      weight,
      style,
      ...(range ? { unicodeRange: range } : {}),
    });
    document.fonts.add(f);
  }
  faces.set(file, f);
  return f;
}

function loaded() {
  clearTextLayouts();
  for (const l of listeners) l();
}

// families somebody asked for, so their rarer letters can be fetched when a text holds one
const inUse = new Set<string>();

// the files of a family that wait for a letter they hold
const lateOf = async (family: string): Promise<readonly Face[]> => [
  ...facesOf(family).flatMap(([file, weight, style]) =>
    extrasOf(file).map((x) => [x.file, weight, style, x.range] as const),
  ),
  ...(await loadCuts(family)).map((c) => [c.file, c.weights, "normal", c.range] as const),
];

// loads what draws the characters a run's own font lacks, so canvas and export agree: geist, the
// fallback family of every script in the texts, and the rarer letters of each family in use
export async function ensureScripts(texts: Iterable<string>) {
  const text = [...texts].join("");
  if (!text) return true;
  const ok = await Promise.all([ensureFont("Geist"), ...scriptsIn(text).map(standIn)]);
  const late = (await Promise.all([...inUse].map(async (f) => [f, await lateOf(f)] as const)))
    .flatMap(([family, all]) => all.map((f) => [family, f] as const))
    .filter(([, f]) => touches(f[3]!, text))
    .map(([family, [file, weight, style, range]]) => fontFace(family, file, weight, style, range));
  return (await load(late)) && ok.every(Boolean);
}

// of a family that stands in for others only the file with its script, as geist has the latin
async function standIn(script: Script) {
  const family = SCRIPT_FALLBACK[script];
  // the families asked for in the same breath are counted first
  await null;
  if (isCut(family)) {
    // text set in a chinese face has its letters there; the browser fetches any it lacks
    const has = CUT_FONTS.some((f) => f.script === script && inUse.has(f.family));
    return has ? registerFont(family).then(() => true) : ensureFont(family);
  }
  const { range } = SCRIPTS[script];
  const own = facesOf(family).filter((f) => f[3] === range);
  return load(own.map(([file, weight]) => fontFace(family, file, weight, "normal", range)));
}

function load(files: FontFace[]) {
  const wanted = files.filter((f) => f.status !== "loaded");
  return Promise.all(wanted.map((f) => f.load())).then(
    () => {
      if (wanted.length) loaded();
      return true;
    },
    () => false,
  );
}

// makes a family usable by dom text without fetching it; the browser pulls only the ranges it draws
export async function registerFont(family: string) {
  for (const [file, weight, style, range] of facesOf(family))
    fontFace(family, file, weight, style, range);
  for (const [file, weight, style, range] of await lateOf(family))
    fontFace(family, file, weight, style, range);
}

// resolves true once the family can be drawn with: its first files are here, and the rest are
// known to the browser. unknown families are left to the browser
export function ensureFont(family: string) {
  let hit = loads.get(family);
  if (!hit) {
    inUse.add(family);
    const known = registerFont(family).then(() => !isCut(family) || cutsOf(family).length > 0);
    const first = facesOf(family).map(([file, weight, style, range]) =>
      fontFace(family, file, weight, style, range),
    );
    hit = Promise.all([load(first), known]).then(([here, listed]) => {
      const ok = here && listed;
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
  for (const f of BUILT_IN) if (f !== "Geist") void registerFont(f);
  document.fonts.addEventListener("loadingdone", loaded);
}

export function onFontLoad(l: () => void) {
  listeners.add(l);
  return () => {
    listeners.delete(l);
  };
}
