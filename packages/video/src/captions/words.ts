import type { Word } from "./style";

type Said = { words: readonly Word[]; dur: number };
export type Span = readonly [from: number, to: number];

// scripts written without spaces between words
const UNSPACED =
  /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Thai}\p{Script=Lao}\p{Script=Khmer}\p{Script=Myanmar}]/u;

// words as one text, and where each begins and ends in it
export function written(words: readonly { text: string }[]) {
  let text = "";
  const at = words.map((w, i) => {
    const before = words[i - 1]?.text ?? "";
    if (i && !(UNSPACED.test(before) && UNSPACED.test(w.text))) text += " ";
    const from = text.length;
    text += w.text;
    return [from, text.length] as const;
  });
  return { text, at };
}
export const textOf = (words: readonly { text: string }[]) => written(words).text;

export const wordsOf = (text: string) =>
  text
    .split(/\s+/)
    .flatMap((w) => (UNSPACED.test(w) ? segmented(w) : (w.match(/.{1,200}/gsu) ?? [])));

// full stops and brackets stay with the word before them
function segmented(text: string) {
  const out: string[] = [];
  for (const s of new Intl.Segmenter(undefined, { granularity: "word" }).segment(text))
    if (s.isWordLike || !out.length) out.push(s.segment);
    else out[out.length - 1] += s.segment;
  return out;
}

export const middle = (w: Word) => (w.from + w.to) / 2;
// a word cut through belongs to the side with more of it, so a split never shows it twice
export const shown = ({ words, dur }: Said) =>
  words.filter((w) => middle(w) >= 0 && middle(w) < dur);
export const captionText = (c: Said) => textOf(shown(c));

// the last word that has begun; it stays the one being said through the pause after it
export const spokenAt = (words: readonly Word[], at: number) =>
  words.findLastIndex((w) => w.from <= at);

const neat = (n: number) => Math.round(n * 100) / 100;
export const moved = (words: readonly Word[], fn: (t: number) => number) =>
  words.map((w) => ({ ...w, from: neat(fn(w.from)), to: neat(fn(w.to)) }));
export const shiftWords = (words: readonly Word[], by: number) => moved(words, (t) => t + by);
export const stretchWords = (words: readonly Word[], by: number) => moved(words, (t) => t * by);

// lays words over stretches of time, each for about as long as it takes to say
export function spread(texts: readonly string[], spans: readonly Span[]): Word[] {
  const long = (t: string) => t.length + 2;
  const room = spans.reduce((n, [a, b]) => n + b - a, 0);
  const each = room / texts.reduce((n, t) => n + long(t), 0);
  let said = 0;
  return texts.map((text) => {
    const [a, b] = [said, said + long(text) * each];
    said = b;
    let before = 0;
    // a word does not run across a silence: it goes where its middle falls
    const [from, to] = spans.find((s, i) => {
      if ((a + b) / 2 < before + s[1] - s[0] || i === spans.length - 1) return true;
      before += s[1] - s[0];
      return false;
    })!;
    return {
      text,
      from: neat(from + Math.max(0, a - before)),
      to: neat(Math.min(to, from + b - before)),
    };
  });
}

// the most words two lists have in common, in order, as pairs of places in each
function common(old: readonly Word[], texts: readonly string[]) {
  const same = (i: number, j: number) => old[i]!.text === texts[j];
  // the longest match from each pair of places on
  const long = Array.from({ length: old.length + 1 }, () => new Uint16Array(texts.length + 1));
  for (let i = old.length - 1; i >= 0; i--)
    for (let j = texts.length - 1; j >= 0; j--)
      long[i]![j] = same(i, j)
        ? long[i + 1]![j + 1]! + 1
        : Math.max(long[i + 1]![j]!, long[i]![j + 1]!);
  const out: [number, number][] = [];
  for (let [i, j] = [0, 0]; i < old.length && j < texts.length; )
    if (same(i, j)) out.push([i++, j++]);
    else if (long[i + 1]![j]! >= long[i]![j + 1]!) i++;
    else j++;
  return out;
}

// new text for a line: words that stay keep their times, and new ones share the time of those
// they replace, or of the one they were put beside
export function retime(old: readonly Word[], text: string, dur: number): Word[] {
  const texts = wordsOf(text);
  if (!old.length) return spread(texts, [[0, dur]]);
  const out: Word[] = [];
  let [i0, j0] = [0, 0];
  for (const [i, j] of [...common(old, texts), [old.length, texts.length] as const]) {
    const gone = old.slice(i0, i);
    const fresh = texts.slice(j0, j);
    const next = old[i];
    [i0, j0] = [i + 1, j + 1];
    if (gone.length === fresh.length) out.push(...gone.map((w, k) => ({ ...w, text: fresh[k]! })));
    else if (gone.length && fresh.length)
      out.push(...spread(fresh, [[gone[0]!.from, gone.at(-1)!.to]]));
    else if (fresh.length && out.length) {
      const beside = out.pop()!;
      out.push(...spread([beside.text, ...fresh], [[beside.from, beside.to]]));
    } else if (fresh.length && next) {
      out.push(...spread([...fresh, next.text], [[next.from, next.to]]));
      continue;
    }
    if (next) out.push(next);
  }
  return out;
}

// the words of a clip whose text was changed; those a trim has hidden stay as they are
export function rewritten(c: Said, text: string) {
  const now = shown(c);
  const at = now[0] ? c.words.indexOf(now[0]) : 0;
  return [
    ...c.words.slice(0, at),
    ...retime(now, text, c.dur),
    ...(now[0] ? c.words.slice(at + now.length) : []),
  ];
}

const plain = (s: string) => [...s.toLowerCase()].filter((ch) => /[\p{L}\p{N}]/u.test(ch));

// speech models give times for bare words and the punctuation only in the whole text; the letters
// both share say which word of the text was said when
export function punctuated(text: string, bare: readonly Word[]): Word[] {
  const at = bare.flatMap((w) => plain(w.text).map(() => w));
  const texts = wordsOf(text);
  if (plain(text).join("") !== bare.flatMap((w) => plain(w.text)).join("")) return [...bare];
  let n = 0;
  const out: Word[] = [];
  for (const t of texts) {
    const long = plain(t).length;
    const last = out.at(-1);
    if (long) out.push({ text: t, from: at[n]!.from, to: at[n + long - 1]!.to });
    // a dash on its own was not said
    else if (last) last.text = `${last.text} ${t}`;
    n += long;
  }
  return out;
}
