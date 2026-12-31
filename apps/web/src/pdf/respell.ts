import type { TextRun } from "@arture/schema";

export type Spot = { from: number; to: number };

// words with others in these places, each set like the first of those it stands in for
export function respell(runs: readonly TextRun[], spots: readonly Spot[], words: string) {
  const out: TextRun[] = [];
  let at = 0;
  for (const run of runs) {
    const end = at + run.text.length;
    let text = "";
    let from = at;
    for (const spot of spots) {
      if (spot.to <= at || spot.from >= end) continue;
      text += run.text.slice(from - at, Math.max(spot.from, at) - at);
      if (spot.from >= at) text += words;
      from = Math.min(spot.to, end);
    }
    text += run.text.slice(from - at);
    if (text) out.push({ ...run, text });
    at = end;
  }
  return out;
}

// every place some words are at, whether they are written large or small
export function placesOf(text: string, wanted: string): Spot[] {
  const [all, one] = [text.toLocaleLowerCase(), wanted.toLocaleLowerCase()];
  // a letter that takes more room as a small one would shift all places after it
  if (!one || all.length !== text.length) return one ? exact(text, wanted) : [];
  return exact(all, one);
}

function exact(text: string, wanted: string) {
  const spots: Spot[] = [];
  for (let at = text.indexOf(wanted); at >= 0; at = text.indexOf(wanted, at + wanted.length))
    spots.push({ from: at, to: at + wanted.length });
  return spots;
}
