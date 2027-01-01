import { MONTHS, realDate } from "./dates";
import { isDate, isPercent, plain, written } from "./number";

export type Value = number | string | boolean;
export type Typed = { value: Value | { f: string } | null; format?: string };

const NUMBER =
  /^([-+]?)\s*([$€£¥₹]?)\s*([-+]?)((?:\d{1,3}(?:,\d{3})+|\d+)?(\.\d*)?(?:[eE][+-]?\d+)?)\s*([€£¥₹]?)\s*(%?)$/;
const month = (s: string) =>
  s.length < 3 ? 0 : MONTHS.findIndex((m) => m.toLowerCase().startsWith(s.toLowerCase())) + 1;

// what somebody typed into a cell: a formula, a number, a date, yes or no, or words.
// a leading apostrophe keeps anything as words
export function readInput(text: string, format?: string, dayFirst?: boolean): Typed {
  if (text === "") return { value: null };
  if (text[0] === "=" && text.length > 1) return { value: { f: text } };
  if (text[0] === "'") return { value: text.slice(1) };
  if (format === "@") return { value: text };
  const s = text.trim();
  const m = NUMBER.exec(s) ?? NUMBER.exec(s.replace(/^\((.*)\)$/, "-$1"));
  if (m && /\d/.test(m[4]!) && !(m[1] && m[3])) {
    const n = Number(m[4]!.replaceAll(",", "")) * (m[1] === "-" || m[3] === "-" ? -1 : 1);
    const places = m[5] && m[5].length > 1 ? `.${"0".repeat(m[5].length - 1)}` : "";
    // in a percent cell 5 means 5%
    if (m[7] || (isPercent(format) && !m[2]))
      return { value: Number((n / 100).toPrecision(15)), ...(m[7] && { format: `0${places}%` }) };
    const money = m[2] || m[6];
    if (money)
      return {
        value: n,
        format: m[2] ? `"${money}"#,##0${places && ".00"}` : `#,##0${places && ".00"} "${money}"`,
      };
    return { value: n, ...(m[4]!.includes(",") && { format: `#,##0${places && ".00"}` }) };
  }
  if (/^(true|false)$/i.test(s)) return { value: s.toLowerCase() === "true" };
  return readDate(s, dayFirst ?? dayLeads(format)) ?? { value: text };
}

let ours: boolean | undefined;
// 5/2 is the fifth of February in most places and the second of May in some
function dayComesFirst() {
  if (ours === undefined) {
    const kinds = new Intl.DateTimeFormat().formatToParts(0).map((p) => p.type);
    ours = kinds.indexOf("day") < kinds.indexOf("month");
  }
  return ours;
}
// a cell that writes its dates one way reads them that way too
const dayLeads = (format?: string) =>
  isDate(format) && /d.*m|m.*d/i.test(format!) ? /d.*m/i.test(format!) : undefined;
const SHORT = /^(\d{1,2})([/.-])(\d{1,2})\2(\d{4}|\d{2})$/;
// which way round a whole list writes them, when one of its dates can only be read one way
export function orderOf(texts: Iterable<string>): boolean | undefined {
  for (const t of texts) {
    const m = SHORT.exec(t.trim());
    if (m && Number(m[1]) > 12 !== Number(m[3]) > 12) return Number(m[1]) > 12;
  }
  return undefined;
}

// more hours than a day has are a length of time, such as the 38:30 of a week
function readHours(s: string): Typed | null {
  const m = /^(\d{2,4}):([0-5]\d)$/.exec(s);
  if (!m || Number(m[1]) < 24) return null;
  return { value: (Number(m[1]) * 60 + Number(m[2])) / 1440, format: "[h]:mm" };
}

function readDate(s: string, dayFirst?: boolean): Typed | null {
  const long = readHours(s);
  if (long) return long;
  const [, day = "", time = ""] =
    /^(.*?)(?:(?:^|\s+|T)(\d{1,2}:\d{2}(?::\d{2})?(?:\s*[ap]m)?))?$/i.exec(s) ?? [];
  const t = time ? readTime(time) : null;
  if (time && !t) return null;
  if (!day) return t && { value: t.part, format: t.format };
  const now = new Date().getFullYear();
  let at: number | null = null;
  let format = "yyyy-mm-dd";
  const full = (y: string) =>
    y.length === 2 ? Number(y) + (Number(y) < 50 ? 2000 : 1900) : Number(y);
  let m = /^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})$/.exec(day);
  if (m) at = realDate(Number(m[1]), Number(m[2]), Number(m[3]));
  m = SHORT.exec(day);
  // 1-2-26 may as well be a code, and dots are only used with the day in front
  if (m && (m[2] === "/" || m[4]!.length === 4)) {
    const [, a, by, b, y] = m as unknown as [string, string, string, string, string];
    const first = by === "." || (orderOf([day]) ?? dayFirst ?? dayComesFirst());
    at = realDate(full(y), Number(first ? b : a), Number(first ? a : b));
    format = first ? `d${by}m${by}yyyy` : `m${by}d${by}yyyy`;
  }
  m = /^(\d{1,2})[ -]([a-z]{3,9})\.?(?:[ -,]+(\d{4}|\d{2}))?$/i.exec(day);
  if (m && month(m[2]!))
    [at, format] = [realDate(m[3] ? full(m[3]) : now, month(m[2]!), Number(m[1])), "d mmm yyyy"];
  m = /^([a-z]{3,9})\.? (\d{1,2})(?:,? (\d{4}))?$/i.exec(day);
  if (m && month(m[1]!))
    [at, format] = [realDate(m[3] ? Number(m[3]) : now, month(m[1]!), Number(m[2])), "mmm d, yyyy"];
  if (at === null) return null;
  return t ? { value: at + t.part, format: `${format} ${t.format}` } : { value: at, format };
}

function readTime(s: string): { part: number; format: string } | null {
  const m = /^(\d{1,2}):(\d{2})(?::(\d{2}))?\s*([ap]m)?$/i.exec(s)!;
  const [h, min, sec] = [Number(m[1]), Number(m[2]), Number(m[3] ?? 0)];
  if (h > (m[4] ? 12 : 23) || min > 59 || sec > 59) return null;
  const hours = m[4] ? (h % 12) + (/p/i.test(m[4]) ? 12 : 0) : h;
  return {
    part: (hours * 3600 + min * 60 + sec) / 86400,
    format: `${m[4] ? "h" : "hh"}:mm${m[3] ? ":ss" : ""}${m[4] ? " AM/PM" : ""}`,
  };
}

// the other way: what stands in the cell once it is opened again
export function inputOf(v: Value | null | undefined, format?: string): string {
  if (v === null || v === undefined) return "";
  if (typeof v === "boolean") return v ? "TRUE" : "FALSE";
  if (typeof v === "string") {
    const again = readInput(v, format).value;
    return again === v ? v : `'${v}`;
  }
  if (isPercent(format)) return `${plain(Number((v * 100).toPrecision(15)))}%`;
  if (isDate(format) && v >= 0) {
    const said = written(v, format).text;
    // only when it reads back as the same moment
    if (readInput(said, format).value === v) return said;
    const [day, clock] = [Math.floor(v), v % 1 > 0];
    const iso = `${day ? "yyyy-mm-dd" : ""}${day && clock ? " " : ""}${clock ? "hh:mm:ss" : ""}`;
    return written(v, iso || "yyyy-mm-dd").text;
  }
  return String(v);
}
