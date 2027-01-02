import { type Face, facesOf } from "./font-catalogue";
import { extrasOf, touches } from "./font-extras";
import { SCRIPT_FALLBACK, scriptsIn } from "./indic-fonts";
import { cutsOf, isCut } from "./world-fonts";

export type FontFile = { url: string; weight: string; italic: boolean; range?: string };
export type FallbackFile = FontFile & { family: string };

// the woff2 files that draw a text in a family at a weight, several when split by unicode range;
// a weight like "100 900" is a variable file
export function fontFiles(family: string, weight: number, italic = false, text = ""): FontFile[] {
  const at = (file: string, weight: string, italic = false, range?: string): FontFile => {
    return { url: `/fonts/${file}.woff2`, weight, italic, ...(range && { range }) };
  };
  if (isCut(family))
    return cutsOf(family)
      .filter((c) => touches(c.range, text))
      .map((c) => at(c.file, c.weights, false, c.range));
  const all = facesOf(family);
  const ranged = all.filter((f) => f[3]);
  if (ranged.length) return ranged.map((f) => at(f[0], f[1], false, f[3]));
  const styled = all.filter((f) => (f[2] === "italic") === italic);
  const pool = styled.length ? styled : all;
  const own = pool.find((f) => covers(f[1], weight)) ?? nearest(pool, weight);
  if (!own) return [];
  const slant = own[2] === "italic";
  const extra = extrasOf(own[0]).filter((x) => touches(x.range, text));
  return [at(own[0], own[1], slant), ...extra.map((x) => at(x.file, own[1], slant, x.range))];
}

// a family whose letters we can draw as outlines
export const isOurs = (family: string) => isCut(family) || facesOf(family).length > 0;

// files tried after a run's own font for the scripts in its text, ending with the rupee carrier
export function fallbackFiles(text: string): FallbackFile[] {
  const of = (family: string) => fontFiles(family, 400, false, text).map((f) => ({ ...f, family }));
  // the latin of a fallback is geist's to draw
  return [
    ...scriptsIn(text)
      .flatMap((s) => of(SCRIPT_FALLBACK[s]))
      .filter((f) => f.range && !f.range.startsWith("U+0000")),
    ...of("Geist"),
  ];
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
