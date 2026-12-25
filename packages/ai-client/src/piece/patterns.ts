// how days, hours, places and numbers are written when somebody types them in passing
const DAY = "(?:mon|tues|wednes|thurs|fri|satur|sun)days?";
const MONTH =
  "(?:jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|june?|july?|aug(?:ust)?|sept?(?:ember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)";
const NTH = "\\d{1,2}(?:st|nd|rd|th)?";
const DM = `(?:${NTH}(?:\\s*(?:to|-|–|and|&)\\s*${NTH})?\\s+(?:of\\s+)?${MONTH}|${MONTH}\\s+${NTH}(?:\\s*(?:to|-|–)\\s*${NTH})?)\\b(?:,?\\s+(?:19|20)\\d\\d)?`;
export const DATES = [
  `(?:(?:this|next|every)\\s+)?${DAY}\\b,?\\s+(?:the\\s+)?${DM}`,
  DM,
  "\\d{1,2}[/.]\\d{1,2}[/.]\\d{2,4}|\\d{4}-\\d\\d-\\d\\d",
  `(?:(?:this|next|every)\\s+)?${DAY}\\b(?:\\s+(?:and|to|&)\\s+${DAY}\\b)?`,
  "today|tonight|tomorrow|(?:this|next)\\s+(?:weekend|week|month)",
];
const CLOCK = "\\d{1,2}(?:[:.]\\d\\d)?\\s*(?:[ap]\\.?m\\b\\.?)?";
export const TIMES = [
  `(?:from\\s+)?${CLOCK}\\s*(?:to|till|until|-|–)\\s*\\d{1,2}(?:[:.]\\d\\d)?\\s*[ap]\\.?m\\b`,
  "\\d{1,2}(?:[:.]\\d\\d)?\\s*[ap]\\.?m\\b(?:\\s*(?:to|till|until|-|–)\\s*(?:late|midnight|sundown))?",
  "\\d{1,2}[:]\\d\\d(?:\\s*(?:to|-|–)\\s*\\d{1,2}[:]\\d\\d)?",
  "(?:half past|quarter (?:past|to))\\s+\\w+|noon|midnight|\\w+ o'clock",
  "\\d{1,2}\\s+(?:to|till|until)\\s+\\d{1,2}\\b(?!\\s*(?:st|nd|rd|th|%|\\w*day))",
];
const either = (words: string) =>
  words
    .split(" ")
    .map((w) => `[${w[0]!.toUpperCase()}${w[0]}]${w.slice(1)}`)
    .join("|");
const STREET = either(
  "street st road rd lane ln avenue ave court close drive way row terrace boulevard quay",
);
const VENUE = either(
  "hall park house studio club room square market centre center church garden gardens hotel theatre theater library gallery barn farm museum arena bay beach warehouse pier school",
);
export const CAP = "[A-Z][\\w'&-]*";
export const ADDRESS = new RegExp(
  `\\b(?:(?:Flat|Unit|Suite|Apt|Apartment|Shop)\\.?\\s+\\w+,?\\s+)?\\d+[a-zA-Z]?\\s+(?:${CAP}\\s+){1,3}(?:${STREET})\\b`,
);
const ROAD = new RegExp(`\\b(?:${CAP}\\s+){1,3}(?:${STREET})\\b`);
const SPOT = new RegExp(
  `\\b(?:[Tt]he\\s+)?(?:(?:${CAP}\\s+){1,3}(?:${VENUE})\\b|(?:Studio|Hall|Room|Club|Warehouse|Pier)\\s+(?:${CAP}|\\d+))(?:\\s+[A-Z0-9]\\b)?`,
);
const AT = new RegExp(
  `\\b(?:at|in)\\s+((?:the\\s+)?${CAP}(?:\\s+(?:(?:of|the|and|&)\\s+)?${CAP})*)`,
);
// "at the old mill", though not "at the weekend"
const LOOSE =
  /\bat\s+((?:the|our|my)\s+(?!week|end\b|same|top|foot|door|moment)[a-z][\w ]{2,30}?)(?=[,.;]|$|\s(?:on|from|at|with)\b)/;
// a name on its own between two commas
export const PROPER =
  /^(?:[Tt]he\s+)?[A-Z0-9][\w'&.-]*(?:\s+(?:(?:and|&|of|the)\s+)?[A-Z&0-9][\w'&.-]*)*$/;
export const EMAIL = /[\w.+-]+@[\w-]+(?:\.[\w-]+)+/;
export const SITE =
  /(?:https?:\/\/)?(?:[a-z0-9-]+\.)+[a-z]{2,}(?:\/[\w./-]*\w)?|(?<![\w.])@\w{3,}/i;
export const PHONE = /(?<![\d$€£.])\+?\(?\d[\d ()-]{5,}\d(?![\d%])/g;
export const OFFER =
  /(?:up to\s+)?\d+\s*(?:%|percent)\s*off(?:\s+(?:all|every|any)(?: (?!this|only|at\b|on\b|until)\w+)*)?|buy one[^,.;]*|half price|free [^,.;]*|[$€£]?\d+ off/i;
export const PRICE =
  /[$€£]\s?\d[\d,.]*(?<![,.])(?:\s*(?:a|an|per|\/)\s*\w+)?|\d+(?:[.,]\d+)?\s*(?:dollars?|euros?|pounds?)(?:\s*(?:a|per)\s*\w+)?|free (?:entry|admission|event)|entry (?:is )?free/i;
export const ITEM =
  /(?<![\p{L}\d])(?!(?:to|from|open|till)\b)[\p{L}'][\p{L}' ]+?\s+[$€£]?\d+(?:[.,]\d\d?)?\b(?!\s*(?:to|am|pm|%|percent|:))/gu;

export const first = (text: string, all: string[]) => {
  for (const s of all) {
    const m = text.match(new RegExp(`\\b(?:${s})`, "i"))?.[0].trim();
    if (m) return m;
  }
};

// digits enough for a phone, and not a span of years or a date
export function phoneOf(text: string) {
  return [...text.matchAll(PHONE)]
    .map((m) => m[0].trim())
    .find((p) => {
      const n = p.replace(/\D/g, "").length;
      return n >= 7 && n <= 15 && !/^\d{4}\s*-\s*(?:\d{4}|\d\d-\d\d)$/.test(p);
    });
}

export function placeOf(text: string) {
  const road = (text.match(ADDRESS) ?? text.match(ROAD))?.[0];
  const spot = (text.match(SPOT) ?? (text.match(AT) ?? text.match(LOOSE))?.slice(1))?.[0];
  if (!spot || !road || spot.includes(road) || road.includes(spot)) return road ?? spot;
  return `${spot}, ${road}`;
}
