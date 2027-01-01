import { type Resume, shown } from "./model";
import { textOf } from "./write/text";

const COMMON = new Set(
  `a about above across after all also an and any are as at be been being both but by can could day days do does each
etc even every few for from get give good great had has have he her here him his how i if in into is it its join just
know like ll look looking make many may me more most much must my need new no nor not now of off on one only or other
our out over own part per plus re role same see she should so some such take than that the their them then there these
they this those through to too together under up us use using ve very want was we well were what when where which
while who whom why will with within work would year years you your able ability across apply applicant applicants
based benefits best candidate candidates career company competitive day description desired employer equal excellent
experience experienced environment excited fast full help high hours ideal including job knowledge least level life
location love minimum offer opportunity opportunities paced people plus position preferred proven qualifications
required requirements responsibilities responsible salary seeking skills someone strong success support team teams
time understanding values week working world remote hybrid office bonus insurance leave pension holiday every
background bring candidate daily drive ensure passion passionate relevant similar tasks things way ways familiar`.split(
    /\s+/,
  ),
);

// one form for plan, plans, planned and planning
const stem = (w: string) =>
  w.length < 5 || /[+#.\d]/.test(w)
    ? w
    : w.replace(/(ies)$/, "y").replace(/(ments?|ings?|ed|es|s|er|ers|e)$/, "");
const wordsIn = (s: string) => s.match(/[\p{L}\d][\p{L}\d+#.]*[\p{L}\d+#]|[\p{L}\d]/gu) ?? [];
const plain = (w: string) => w.toLowerCase();

export type Match = { word: string; times: number; has: boolean };

// the words a job asks for most, and whether the resume has them.
// those with a capital inside a sentence or a sign in them, like SQL or C++, are names of things and count double
export function matchJob(r: Resume, job: string): Match[] {
  const mine = new Set(wordsIn(textOf(r)).map((w) => stem(plain(w))));
  const found = new Map<string, { word: string; times: number; score: number }>();
  const add = (word: string, score: number) => {
    const key = word
      .split(" ")
      .map((w) => stem(plain(w)))
      .join(" ");
    const f = found.get(key);
    if (!f) found.set(key, { word, times: 1, score });
    else {
      f.times++;
      f.score += score;
      // the shortest way it is written, with the capital of a name
      if (word.length < f.word.length || (word.length === f.word.length && word !== plain(word)))
        f.word = word;
    }
  };
  for (const line of job.split(/[\n.!?;:•()]+(?=\s|$)/)) {
    const words = wordsIn(line);
    words.forEach((w, i) => {
      const common = COMMON.has(plain(w)) || w.length < 2 || /^\d+$/.test(w);
      if (common) return;
      const name = named(w) || (i > 0 && /^\p{Lu}/u.test(w));
      add(name ? w : plain(w), name ? 2 : 1);
      const next = words[i + 1];
      // two capitals side by side are one name, such as MS Project
      if (name && next && /^\p{Lu}/u.test(next) && line.includes(`${w} ${next}`)) {
        add(`${w} ${next}`, 2.5);
        return;
      }
      if (next && !COMMON.has(plain(next)) && !/^\d+$/.test(next) && line.includes(`${w} ${next}`))
        add(`${plain(w)} ${plain(next)}`, 0.9);
    });
  }
  const all = [...found.entries()].filter(([key, f]) =>
    key.includes(" ") ? f.times > 1 || f.score > 2 : f.score > 1,
  );
  // a pair says more than each of its halves
  const pairs = all.filter(([k]) => k.includes(" ")).flatMap(([k]) => k.split(" "));
  return all
    .filter(([key, f]) => key.includes(" ") || named(f.word) || !pairs.includes(key))
    .sort((a, b) => b[1].score - a[1].score)
    .slice(0, 24)
    .map(([key, { word, times }]) => ({
      word,
      times,
      has: key.split(" ").every((k) => mine.has(k)),
    }));
}
const named = (w: string) => /\p{L}[+#\d]|\d\p{L}|\p{Ll}\p{Lu}|^\p{Lu}{2,}$/u.test(w);

const NUMBER = /\d+(?:[.,]\d+)*/g;
const numbers = (s: string) =>
  (s.match(NUMBER) ?? []).map((n) => n.replace(/,/g, "").replace(/\.0+$/, ""));
// words with a capital that do not begin a sentence, and those with one inside
const names = (s: string) =>
  [...s.matchAll(/[\p{L}\d][\p{L}\d+#&'-]*/gu)]
    .filter(
      (m) =>
        named(m[0]) || (/^\p{Lu}/u.test(m[0]) && !/(^|[.!?:•\n]\s*)$/.test(s.slice(0, m.index))),
    )
    .map((m) => m[0]);

// what a new text says that nothing it was made from does: numbers and names.
// a resume with something made up in it can cost somebody a job, so these are never let through
export function invented(text: string, from: readonly string[]): string[] {
  const all = from.join("\n");
  const known = new Set(numbers(all));
  const words = new Set(wordsIn(all).map((w) => stem(plain(w))));
  return [
    ...numbers(text).filter((n) => !known.has(n)),
    ...names(text).filter((w) =>
      wordsIn(w).some((x) => !words.has(stem(plain(x))) && !COMMON.has(plain(x))),
    ),
  ].filter((w, i, list) => list.indexOf(w) === i);
}
