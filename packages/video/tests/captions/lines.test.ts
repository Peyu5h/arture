import { expect, test } from "vitest";
import {
  CaptionStyle,
  makeLines,
  punctuated,
  spokenAt,
  spread,
  textOf,
  usualChars,
  usualStyle,
  type Word,
  wordsOf,
} from "../../src";

const FPS = 30;
// said one after another, ten frames each, with a gap before the ones after a "|"
const said = (text: string) => {
  let at = 0;
  return text.split(" ").flatMap((t): Word[] => {
    at += t === "|" ? 40 : 10;
    return t === "|" ? [] : [{ text: t, from: at - 10, to: at }];
  });
};
const texts = (text: string, chars: number) =>
  makeLines(said(text), { chars, fps: FPS }).map((l) => textOf(l.words));

test("lines are as few as fit and even in length", () => {
  expect(texts("nobody tells you how quiet the first morning is", 30)).toEqual([
    "nobody tells you how quiet",
    "the first morning is",
  ]);
  expect(texts("a b c", 40)).toEqual(["a b c"]);
  expect(texts("unbelievably long", 4)).toEqual(["unbelievably", "long"]);
});

test("a pause or the end of a sentence starts a new line", () => {
  expect(texts("so | here we are", 40)).toEqual(["so", "here we are"]);
  expect(texts("We walked home late. Then it rained", 30)).toEqual([
    "We walked home late.",
    "Then it rained",
  ]);
  // too short to stand alone
  expect(texts("Yes. We walked home late", 40)).toEqual(["Yes. We walked home late"]);
});

test("a line stays until the next one when that is soon, and never overlaps it", () => {
  const lines = makeLines(said("one two three | | four"), { chars: 7, fps: FPS });
  expect(lines.map((l) => [l.start, l.dur])).toEqual([
    [0, 20],
    [20, 10 + 15],
    [110, 10 + 15],
  ]);
  const quick = said("a b c d").map((w) => ({ ...w, from: w.from / 40, to: w.to / 40 }));
  const packed = makeLines(quick, { chars: 1, fps: FPS });
  packed.forEach((l, i) => {
    if (i) expect(l.start).toBe(packed[i - 1]!.start + packed[i - 1]!.dur);
  });
});

test("words are laid over sound and not over the silence between", () => {
  const words = spread(wordsOf("one two three four"), [
    [0, 50],
    [100, 150],
  ]);
  for (const w of words) expect(w.to <= 50 || w.from >= 100, w.text).toBe(true);
  expect(words[0]!.from).toBe(0);
  expect(words.at(-1)!.to).toBe(150);
  expect(spokenAt(words, 60)).toBe(1);
  expect(spokenAt(words, -1)).toBe(-1);
});

test("scripts without spaces are cut into words and put back as they were", () => {
  const text = "今日は天気がいいですね。散歩しましょう！";
  expect(wordsOf(text).length).toBeGreaterThan(4);
  expect(textOf(wordsOf(text).map((t) => ({ text: t })))).toBe(text);
  const arabic = "صباح الخير يا أصدقاء";
  expect(textOf(wordsOf(arabic).map((t) => ({ text: t })))).toBe(arabic);
  expect(wordsOf("x".repeat(450)).map((w) => w.length)).toEqual([200, 200, 50]);
  expect(wordsOf("  ")).toEqual([]);
});

test("bare words from a speech model get their punctuation from the text", () => {
  const bare = said("well its twenty five to nine");
  const done = punctuated("Well, it's twenty-five - to nine.", bare);
  expect(done.map((w) => w.text)).toEqual(["Well,", "it's", "twenty-five -", "to", "nine."]);
  expect(done[2]).toMatchObject({ from: 20, to: 40 });
  // a text that says something else is not trusted
  expect(punctuated("Another thing", bare)).toEqual(bare);
});

test("the usual line fits the frame it is on", () => {
  const upright = { w: 1080, h: 1920 };
  const wide = { w: 1920, h: 1080 };
  expect(usualStyle(upright)).toMatchObject({ size: 65, y: 0.8 });
  expect(usualChars(upright, usualStyle(upright))).toBe(25);
  expect(usualChars(wide, usualStyle(wide))).toBe(42);
  expect(usualChars(upright, CaptionStyle.parse({ size: 65, look: "big" }))).toBe(16);
});
