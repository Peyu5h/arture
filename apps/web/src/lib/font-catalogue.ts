import { clearTextLayouts } from "@arture/engine";
import { CANVAS_FACES } from "./canvas-fonts";
export type FontCategory = "Sans" | "Serif" | "Display" | "Script" | "Mono";
type Face = readonly [file: string, weight: string, style?: string];
export type CatalogueFont = {
  family: string;
  cat: FontCategory;
  weight: number;
  faces: readonly Face[];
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
];

const loads = new Map<string, Promise<boolean>>();
const listeners = new Set<() => void>();

// resolves true once every face of the family is registered; unknown families are left to the browser
export function ensureFont(family: string) {
  const f = CATALOGUE.find((x) => x.family === family);
  if (!f) return Promise.resolve(true);
  let hit = loads.get(family);
  if (!hit) {
    hit = Promise.all(
      f.faces.map(async ([file, weight, style = "normal"]) => {
        const face = new FontFace(family, `url(/fonts/${file}.woff2)`, { weight, style });
        document.fonts.add(await face.load());
      }),
    ).then(
      () => {
        clearTextLayouts();
        for (const l of listeners) l();
        return true;
      },
      () => {
        loads.delete(family);
        return false;
      },
    );
    loads.set(family, hit);
  }
  return hit;
}

export function onFontLoad(l: () => void) {
  listeners.add(l);
  return () => {
    listeners.delete(l);
  };
}

// the woff2 file that draws a family at a weight; a range like "100 900" is a variable file
export function fontFile(family: string, weight: number, italic = false) {
  const own = CANVAS_FACES.filter((f) => f.family === family);
  if (own.length) {
    const styled = own.filter((f) => (f.style === "italic") === italic);
    const pool = styled.length ? styled : own;
    const f = pool.find((x) => covers(x.weight, weight)) ?? pool[0]!;
    return { url: f.url, weight: f.weight, italic: f.style === "italic" };
  }
  const c = CATALOGUE.find((x) => x.family === family);
  if (!c) return null;
  const face = c.faces.find(([, w]) => w.includes(" ")) ?? nearest(c.faces, weight);
  return face ? { url: `/fonts/${face[0]}.woff2`, weight: face[1], italic: false } : null;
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
