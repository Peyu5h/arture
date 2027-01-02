import { z } from "zod";
import type { Script } from "./indic-fonts";

// families with thousands of letters, in about a hundred cuts each (scripts/world-fonts.mjs).
// the list of what each cut holds is fetched with the first text that needs the family, then
// only the cuts that text touches
export type CutFont = { family: string; slug: string; script: Script; weights: string };
const cut = (family: string, slug: string, script: Script, weights = "400"): CutFont => ({
  family,
  slug,
  script,
  weights,
});
export const CUT_FONTS: readonly CutFont[] = [
  cut("Noto Sans SC", "noto-sans-sc", "han", "100 900"),
  cut("Ma Shan Zheng", "ma-shan-zheng", "han"),
  cut("ZCOOL KuaiLe", "zcool-kuaile", "han"),
  cut("Noto Sans JP", "noto-sans-jp", "han", "100 900"),
  cut("Kaisei Tokumin", "kaisei-tokumin", "han"),
  cut("Noto Sans KR", "noto-sans-kr", "hangul", "100 900"),
  cut("Black Han Sans", "black-han-sans", "hangul"),
];
const BY_FAMILY = new Map(CUT_FONTS.map((f) => [f.family, f]));
export const isCut = (family: string) => BY_FAMILY.has(family);

export type Cut = { file: string; weights: string; range: string };
const Ranges = z.array(z.string().startsWith("U+"));
const fetched = new Map<string, Promise<readonly Cut[]>>();
const known = new Map<string, readonly Cut[]>();

// every cut of a family, or none if the list cannot be fetched: asking again tries again
export function loadCuts(family: string) {
  const font = BY_FAMILY.get(family);
  if (!font) return Promise.resolve([]);
  let hit = fetched.get(family);
  if (!hit) {
    const at = `world/${font.slug}`;
    hit = fetch(`/fonts/${at}/ranges.json`)
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))))
      .then((json) => {
        const cuts = Ranges.parse(json).map((range, i) => ({
          file: `${at}/${i}`,
          weights: font.weights,
          range,
        }));
        known.set(family, cuts);
        return cuts;
      })
      .catch(() => {
        fetched.delete(family);
        return [];
      });
    fetched.set(family, hit);
  }
  return hit;
}

// the cuts of a family already listed, for the exporters, which run after the page was drawn
export const cutsOf = (family: string) => known.get(family) ?? [];
