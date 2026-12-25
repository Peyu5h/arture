import { ADDRESS, CAP, EMAIL, PHONE, SITE } from "./patterns";

const MONTHS = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];
const DAYS = ["sun", "mon", "tue", "wed", "thu", "fri", "sat"];
const COUNT = " one two three four five six seven eight nine ten eleven twelve".split(" ");
const MONTH =
  /\b(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)(?:uary|ruary|ch|il|e|y|ust|t(?:ember)?|ember|ober)?\b/gi;
const DAY = /\b(sun|mon|tue|wed|thu|fri|sat)(?:s|nes|rs|ur|r)?(?:days?)?\b/gi;
const YEAR = /\b(?:19|20)\d\d\b/g;
const PRICES = /[$€£¥₹]\s?(\d[\d,]*(?:\.\d+)?)|(\d+(?:\.\d+)?)\s?%/g;
const CLOCK = /\b(\d{1,2})(?:[:.](\d\d))?\s*[ap]\.?m\b|\b(\d{1,2}):(\d\d)\b/gi;
const PEOPLE = new RegExp(
  `\\b(?:Mrs?|Ms|Dr|DJ|Chef|Coach|Prof)\\.?\\s+(${CAP})|\\b(?:RSVP to|[Hh]osted by|[Tt]aught by|[Cc]all)\\s+(${CAP})`,
  "g",
);

const digits = (s: string) => s.replace(/\D/g, "");
const all = (text: string, r: RegExp) =>
  [...text.matchAll(new RegExp(r.source, r.flags.includes("g") ? r.flags : `${r.flags}g`))].map(
    (m) => ({ said: m[0].trim(), parts: m.slice(1).filter((x) => x !== undefined) }),
  );
const short = (s: string) => s.slice(0, 3).toLowerCase();
// capitals are a way to set a word, not another word
const calm = (s: string) =>
  s.replace(/\p{Lu}{2,}/gu, (w) =>
    /^(?:RSVP|DJ|AM|PM)$/.test(w) ? w : w[0] + w.slice(1).toLowerCase(),
  );

// every number somebody could write one of theirs as: 6.30 pm is 18:30, 14/06/27 is 14 June 2027
function numbers(known: string) {
  const out = new Set<number>();
  const add = (n: number) => out.add(n);
  for (const { said } of all(known, /\d[\d,]*(?:\.\d+)?/)) {
    add(Number(said.replaceAll(",", "")));
    for (const n of said.split(/\D+/)) if (n) add(Number(n));
  }
  COUNT.forEach((w, i) => {
    if (w && new RegExp(`\\b${w}\\b`, "i").test(known)) add(i);
  });
  if (/\bnoon|midnight\b/i.test(known)) for (const n of [12, 0]) add(n);
  for (const n of [...out]) {
    if (n > 0 && n < 13) add((n % 12) + 12);
    if (n > 1900 && n < 2100) add(n % 100);
    if (n > 12 && n < 100) add(2000 + n);
  }
  if (/half (?:past|price)/i.test(known)) for (const n of [30, 50]) add(n);
  if (/quarter/i.test(known)) for (const n of [15, 45]) add(n);
  add(0);
  return out;
}

// the day of the week of a date that was given in full
function weekdays(known: string) {
  const full = [
    ...all(
      known,
      /\b(\d{1,2})(?:st|nd|rd|th)?\s+(?:of\s+)?([a-z]{3})[a-z]*,?\s+((?:19|20)\d\d)\b/i,
    ),
    ...all(known, /\b([a-z]{3})[a-z]*\s+(\d{1,2})(?:st|nd|rd|th)?,?\s+((?:19|20)\d\d)\b/i),
  ];
  return full.flatMap(({ parts: [a = "", b = "", y] }) => {
    const [d, m] = Number(a) ? [a, b] : [b, a];
    const month = MONTHS.indexOf(short(m));
    return month < 0 ? [] : [DAYS[new Date(Date.UTC(Number(y), month, Number(d))).getUTCDay()]!];
  });
}

// facts in the words of a design that nobody gave: a phone, an address, a price, a day, a person
export function invented(words: string, known: string): string[] {
  const text = calm(words);
  const theirs = calm(known);
  const low = theirs.toLowerCase();
  const nums = numbers(theirs);
  // the 30 of half past six is not 30 per cent
  const sums = numbers(theirs.replace(CLOCK, " "));
  const has = (n: string | undefined) => !n || nums.has(Number(n.replaceAll(",", "")));
  const knows = (word: string) => low.includes(word.toLowerCase());
  const out: string[] = [];
  let rest = text;
  const check = (r: RegExp, ok: (said: string, parts: string[]) => boolean) => {
    for (const { said, parts } of all(rest, r)) {
      if (!ok(said, parts)) out.push(said);
      rest = rest.replace(said, " ");
    }
  };
  check(EMAIL, knows);
  check(SITE, (s) => knows(s.replace(/^(?:https?:\/\/)?(?:www\.)?/i, "")));
  check(PHONE, (s) => digits(s).length < 6 || digits(theirs).includes(digits(s)));
  check(ADDRESS, (s) => (s.match(/[\w'-]+/g) ?? []).every((w) => w.length < 3 || knows(w)));
  check(PRICES, (_, parts) => parts.every((n) => sums.has(Number(n.replaceAll(",", "")))));
  check(CLOCK, (_, [h, m]) => has(h) && has(m));
  const months = new Set([
    ...all(theirs, MONTH).map((m) => short(m.said)),
    // a date in numbers names its month either way round
    ...all(theirs, /\b(\d{1,4})[/.-](\d{1,2})[/.-](\d{1,4})\b/).flatMap(({ parts }) =>
      parts.slice(0, 2).flatMap((p) => MONTHS[Number(p) - 1] ?? []),
    ),
  ]);
  const week = new Set([...all(theirs, DAY).map((d) => short(d.said)), ...weekdays(theirs)]);
  const dated = /\d/.test(rest);
  check(YEAR, (s) => has(s));
  // "may" and "sun" are words too, unless a number stands by them
  for (const { said } of all(rest, MONTH))
    if (dated && !months.has(short(said)) && (said.length > 3 || !/^(?:may|mar)$/i.test(said)))
      out.push(said);
  for (const { said } of all(rest, DAY))
    if (/day/i.test(said) && !week.has(short(said))) out.push(said);
  for (const { said, parts } of all(rest, PEOPLE)) if (!parts.every(knows)) out.push(said);
  return [...new Set(out)];
}
