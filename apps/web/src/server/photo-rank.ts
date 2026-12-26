import { COLOURS, colourName } from "@arture/assets/colour";
import type { Photo } from "./photos-schema";

type Found = Pick<Photo, "alt" | "author" | "w" | "h" | "color"> & { provider: string };
const words = (s: string) =>
  s
    .toLowerCase()
    .split(/[^\p{L}\p{N}]+/u)
    .filter(Boolean);
// close enough to tell that "running shoes" and "a man runs in new shoes" share both words
const stem = (w: string) => (w.length > 4 ? w.replace(/(n?ning|ing|ies|es|s|ed|y)$/, "") : w);
const SMALL = new Set("a an and at for from in my of on or some the to with".split(" "));
const ASKING = /^(stock )?(photo(graph)?|picture|image|pic|shot)s? (of|with|showing) /;
// names written words, or spells some out: "figures under 'TEAMWORK'"
const LETTERS =
  /\b([Tt]ext|[Ww]ords?|[Ll]etter(s|ing)|[Tt]ypography|[Qq]uote|[Ss]logan|[A-Z]{5,})\b/;

// space to put words in, however it is asked for, and how a photo's own words give it away
const WORDS = "( (for|to put|to add) (the |some |a )?(text|words|copy|headlines?|titles?))";
const ROOM = new RegExp(
  `\\b((with|and|has|having|plenty of|lots of|some|an?) )*((copy|negative|empty|blank|clear|text) ?space${WORDS}?|(space|room)${WORDS})\\b`,
);
const PLAIN =
  /\b(copy ?space|negative space|minimal(ist)?|plain|simple|blank|empty|clear|blurr?(y|ed)|isolated|backdrop|background)\b/i;

// "a photo of coffee beans" is a search for coffee beans, "beans with room for text" for the two
// words every source files such photos under
export const clean = (q: string) =>
  q
    .trim()
    .toLowerCase()
    .replace(/^(an?|some|the) /, "")
    .replace(ASKING, "")
    .replace(/^(an?|some|the) /, "")
    .replace(ROOM, "copy space");

const named = (hex: string) => {
  const n = Number.parseInt(hex.slice(1), 16);
  return colourName(n >> 16, (n >> 8) & 255, n & 255);
};

// each source ranks well by its own means, so its order is only corrected by what the photo says
// about itself: up when it names the search, has the colour or is plain enough to write on as
// asked, down when it is a photo of written words
function sorted<T extends Found>(q: string, list: T[]) {
  const roomy = q.includes("copy space");
  const terms = words(q.replace("copy space", ""))
    .filter((w) => !SMALL.has(w))
    .map(stem);
  const colour = COLOURS.find((c) => terms.includes(stem(c)));
  const place = (p: T, i: number) => {
    const says = new Set(words(p.alt).map(stem));
    const found = terms.filter((t) => says.has(t)).length / (terms.length || 1);
    return (
      i -
      found * 8 -
      (roomy && PLAIN.test(p.alt) ? 6 : 0) -
      (colour && p.color && named(p.color) === colour ? 4 : 0) +
      (LETTERS.test(p.alt) && !LETTERS.test(q) ? 12 : 0)
    );
  };
  return list
    .map((p, i) => ({ p, at: place(p, i) }))
    .sort((a, b) => a.at - b.at)
    .map((x) => x.p);
}

// the sources take turns, and a photo its author put on two of them shows once
export function merge<T extends Found>(q: string, lists: T[][]) {
  const turns = lists.map((l) => sorted(q, l));
  const seen = new Map<string, string>();
  const out: T[] = [];
  for (let i = 0; i < Math.max(0, ...turns.map((l) => l.length)); i++)
    for (const p of turns.flatMap((l) => l[i] ?? [])) {
      const key = `${words(p.author).join(" ")} ${p.w}x${p.h}`;
      if ((seen.get(key) ?? p.provider) !== p.provider) continue;
      seen.set(key, p.provider);
      out.push(p);
    }
  return out;
}
