import type { CaptionClip, Project } from "../model/schema";
import type { CaptionStyle, Word } from "./style";
import { shiftWords, shown, textOf } from "./words";

export interface Line {
  start: number;
  dur: number;
  // in frames from the line's start
  words: Word[];
}

// in seconds
export const PAUSE = 0.7;
const HOLD = 1;
const LINGER = 0.5;
const SENTENCE = /[.!?…。！？؟।]["'”’»)\]]*$/;

// letters that fit one row of the frame, up to what is easy to read at once
export function usualChars(p: Pick<Project, "w">, s: CaptionStyle) {
  const size = s.size * scaleOf(s);
  return Math.max(8, Math.min(42, Math.floor((p.w * (1 - s.margin * 2)) / (size * 0.55))));
}
export const scaleOf = (s: CaptionStyle) => (s.look === "big" || s.look === "one-word" ? 1.5 : 1);

// every word on show, in frames of the timeline
export const allWords = (clips: readonly CaptionClip[]) =>
  clips.flatMap((c) => shiftWords(shown(c), c.start));

// words with their times made into lines of about the same length, broken where the speaker breaks
export function makeLines(words: readonly Word[], o: { chars: number; fps: number }): Line[] {
  const phrases: Word[][] = [];
  for (const w of words) {
    const now = phrases.at(-1);
    const last = now?.at(-1);
    const over =
      last &&
      (w.from - last.to > PAUSE * o.fps ||
        (SENTENCE.test(last.text) && textOf(now!).length * 2 >= o.chars));
    if (!now || over) phrases.push([w]);
    else now.push(w);
  }
  const rows = phrases.flatMap((p) => balanced(p, o.chars));
  const out: Line[] = [];
  let end = 0;
  rows.forEach((row, i) => {
    const start = Math.max(end, Math.floor(row[0]!.from));
    const said = Math.ceil(row.at(-1)!.to);
    const next = rows[i + 1] ? Math.floor(rows[i + 1]![0]!.from) : Number.POSITIVE_INFINITY;
    // a line stays up until the next one if that is soon, so the words do not flicker
    end = Math.max(
      start + 1,
      next - said <= HOLD * o.fps ? next : said + Math.round(LINGER * o.fps),
    );
    out.push({ start, dur: end - start, words: shiftWords(row, -start) });
  });
  return out;
}

function pack(words: readonly Word[], chars: number) {
  const rows: Word[][] = [];
  let long = 0;
  for (const w of words) {
    const more = long + 1 + w.text.length;
    if (rows.length && more <= chars) {
      rows.at(-1)!.push(w);
      long = more;
    } else {
      rows.push([w]);
      long = w.text.length;
    }
  }
  return rows;
}

// as few rows as fit, and the narrowest that still are, so none is left with a single word
function balanced(words: readonly Word[], chars: number) {
  const { length } = pack(words, chars);
  if (length < 2) return [[...words]];
  let width = Math.ceil(textOf(words).length / length);
  while (width < chars && pack(words, width).length > length) width++;
  return pack(words, width);
}
