import type { Photo } from "./photos-schema";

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

// "a photo of coffee beans" is a search for coffee beans
export const clean = (q: string) =>
  q
    .trim()
    .toLowerCase()
    .replace(/^(an?|some|the) /, "")
    .replace(ASKING, "")
    .replace(/^(an?|some|the) /, "");

// each source ranks well by its own means, so its order is only corrected by what the photo says
// about itself: up when it names the search, down when it is a photo of written words
function sorted(q: string, list: Photo[]) {
  const terms = words(q)
    .filter((w) => !SMALL.has(w))
    .map(stem);
  const place = (p: Photo, i: number) => {
    const says = new Set(words(p.alt).map(stem));
    const found = terms.filter((t) => says.has(t)).length / (terms.length || 1);
    return i - found * 8 + (LETTERS.test(p.alt) && !LETTERS.test(q) ? 12 : 0);
  };
  return list
    .map((p, i) => ({ p, at: place(p, i) }))
    .sort((a, b) => a.at - b.at)
    .map((x) => x.p);
}

// the sources take turns, and a photo its author put on two of them shows once
export function merge(q: string, lists: Photo[][]) {
  const turns = lists.map((l) => sorted(q, l));
  const seen = new Map<string, Photo["provider"]>();
  const out: Photo[] = [];
  for (let i = 0; i < Math.max(0, ...turns.map((l) => l.length)); i++)
    for (const p of turns.flatMap((l) => l[i] ?? [])) {
      const key = `${words(p.author).join(" ")} ${p.w}x${p.h}`;
      if ((seen.get(key) ?? p.provider) !== p.provider) continue;
      seen.set(key, p.provider);
      out.push(p);
    }
  return out;
}
