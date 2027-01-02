import { type Entry, search } from "./search";
import type { Related } from "./types";

// words that say where a thing goes rather than what it shows
const PLACES: [asked: RegExp, use: RegExp][] = [
  [/\bcorners?\b/, /^corner/],
  [/\b(borders?|garlands?|swags?)\b/, /^border/],
  [/\bdividers?\b/, /^divider/],
  [/\bframes?\b/, /^(frame|holder)/],
  [/\b(mockups?|screens?|devices?)\b/, /^holder/],
  [/\bwreaths?\b/, /^wreath/],
  [/\b(labels?|badges?|banners?)\b/, /^label/],
  [/\b(textures?|patterns?)\b/, /^background texture/],
  [/\b(scenes?|landscapes?)\b/, /^background scene/],
  [/\b(backgrounds?|backdrops?)\b/, /^background/],
];
const FORM = /\b(illustrations?|drawings?|graphics?|elements?|images?|icons?)\b/g;
// how well a set holds up large on a page: 0 is best. small signs for screens come last
const LARGE: Record<string, number> = {
  solid: 0,
  arture: 0,
  shapes: 1,
  "fluent-emoji": 2,
  "game-icons": 2,
  doodles: 3,
};
const SMALL: Record<string, number> = { ph: 0, lucide: 1, tabler: 2 };
const LAST = 7;

const PERSON = /^(wo)?man |^person /;
const thing = (e: Entry) => e.idea.replace(PERSON, "");

// what fits a page best for an idea and a use ("wedding corner", "price badge", "phone icon"):
// the most fitting and best drawn first, and different things rather than ten alike
export function choose(
  all: readonly Entry[],
  query: string,
  { related, limit = 8 }: { related?: Related | undefined; limit?: number } = {},
) {
  const q = query.trim().toLowerCase();
  const signs = /\bicons?\b/.test(q);
  const place = PLACES.find(([asked]) => asked.test(q));
  const idea = q
    .replace(place?.[0] ?? "", "")
    .replace(FORM, "")
    .trim();
  const shaded = new Set(all.flatMap((e) => (e.set === "fluent-emoji" ? [e.name] : [])));
  const pool = all.filter(
    (e) =>
      (e.kind === "icon") === signs &&
      !e.tone &&
      (!place || place[1].test(e.use)) &&
      // the flat twin of a shaded sticker
      !(e.set === "fluent-emoji-flat" && shaded.has(e.name)),
  );
  const rate = signs ? SMALL : LARGE;
  const said = idea.split(" ");
  const cost = (e: Entry, order: number) => {
    const extra = e.words.filter((w) => !said.includes(w)).length;
    return order + (rate[e.set] ?? LAST) * 2 + (signs ? extra * 4 : 0);
  };
  const { hits, sure } = search(pool, idea, { related }, 80);
  const named = pool.filter((e) => e.words.join(" ") === idea);
  let left = [
    ...named.map((e) => ({ e, cost: cost(e, -6) })),
    ...hits
      .filter((e) => !named.includes(e))
      .map((e, i) => ({ e, cost: cost(e, idea ? i * 0.5 + (i < sure ? 0 : 12) : i * 0.05) })),
  ];
  // a corner that has nothing to do with the idea still beats no corner
  if (place && idea)
    left.push(
      ...pool.filter((e) => !hits.includes(e)).map((e, i) => ({ e, cost: cost(e, 40 + i * 0.05) })),
    );
  const out: Entry[] = [];
  while (out.length < limit && left.length) {
    const best = left.reduce((a, b) => (b.cost < a.cost ? b : a));
    out.push(best.e);
    const last = best.e.words.at(-1)!;
    const alike = (e: Entry) =>
      (thing(e) === thing(best.e) ? 9 : e.words.at(-1) === last ? 3 : 0) +
      (!place && e.use === best.e.use ? 1.5 : 0);
    left = left.flatMap((x) => (x === best ? [] : [{ e: x.e, cost: x.cost + alike(x.e) }]));
  }
  return out;
}
