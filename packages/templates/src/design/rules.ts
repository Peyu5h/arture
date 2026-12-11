import { PALETTES, type Palette } from "./palettes";
import { PAIRINGS, type Pairing, SCALE } from "./type";

// the house rules every template and every agent edit follows; engine lint checks the
// measurable ones (named in brackets) so a design can be judged without a person
export const RULES = [
  "One idea per design: one headline, one supporting line, one call to action.",
  "Keep text at least 4.5% of the short side from every edge; shapes either bleed off the page or keep the same margin [tight_margin].",
  `Size from the scale, as fractions of the short side: display ${SCALE.display}, title ${SCALE.title}, heading ${SCALE.heading}, body ${SCALE.body}, caption ${SCALE.caption}. The headline is at least 1.6 times the body [weak_hierarchy, small_text].`,
  "Two families per design, three at most: a display face and a text face from one pairing. Indian script lines use the pairing's script faces, English lines its latin face [too_many_fonts].",
  "Colour from one palette: bg, surface, ink, muted, one accent; pop at most once [too_many_colours].",
  "Text contrast at least 4.5 (3 for large or bold display text) against what is actually behind it [low_contrast].",
  "Every text fits its box and no line ends with a lone word [overflow, orphan]. Texts never overlap [text_overlap].",
  "Align to a few edges: a shared left edge or a shared centre line, gaps in multiples of 8.",
  "No empty half: an empty area larger than a fifth of the page must be deliberate breathing room around the hero.",
  "Flat by default: no drop shadows or gradients on decorative shapes; shadows only lift photos or cards.",
  "Prices in rupees with the ₹ sign and Indian grouping (₹1,49,999). Dates read 14 Nov 2026.",
  "Political designs: made-up independent candidates only, neutral symbols (star, diamond, pentagon), no party names, colours or symbols.",
] as const;

const score = (tags: readonly string[], words: string[]) =>
  words.reduce(
    (s, w) => s + (tags.some((t) => t === w) ? 2 : tags.some((t) => t.startsWith(w)) ? 1 : 0),
    0,
  );

// the best palettes and pairings for a few words (mood, occasion, script)
export function designKit(query: string, script?: Pairing["script"]) {
  const words = query
    .toLowerCase()
    .split(/[^a-z]+/)
    .filter(Boolean);
  const rank = <T extends { tags: readonly string[] }>(list: readonly T[]) =>
    list
      .map((x) => [score(x.tags, words), x] as const)
      .filter(([s]) => s > 0)
      .sort((a, b) => b[0] - a[0])
      .map(([, x]) => x);
  const pairs = PAIRINGS.filter(
    (p) => !script || p.script === script || (script === "latin" && p.script === "latin"),
  );
  const palettes: Palette[] = rank(PALETTES).slice(0, 3);
  const pairings: Pairing[] = (rank(pairs).length ? rank(pairs) : pairs).slice(0, 3);
  return { palettes: palettes.length ? palettes : PALETTES.slice(0, 3), pairings };
}
