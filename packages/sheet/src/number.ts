import { DAYS, dateOf, MONTHS } from "./dates";

// writes numbers by the format codes every spreadsheet file uses: #,##0.00  0%  yyyy-mm-dd
type Piece =
  | { kind: "text"; text: string }
  | { kind: "digits"; whole: string; decimals: string; exp: string; commas: boolean; scale: number }
  | { kind: "date"; code: string };
type Section = { pieces: Piece[]; percent: number; date: boolean; color?: string };

const PIECE =
  /"([^"]*)"|\\(.)|_.|\*.|\[([^\]]*)\]|(AM\/PM|A\/P|y+|m+|d+|h+|s+(?:\.0+)?)|([#0?][#0?,]*(?:\.[#0?]*)?(?:E[+-]?0+)?,*|\.[#0?]+,*)|([\s\S])/gi;
const cache = new Map<string, Section[]>();

function compile(code: string): Section[] {
  const had = cache.get(code);
  if (had) return had;
  // a semicolon inside quotes is text
  const parts = code.match(/(?:"[^"]*"|\\.|\[[^\]]*\]|[^;])+|(?<=;)(?=;|$)/g) ?? [code];
  const sections = parts.map(section);
  cache.set(code, sections);
  return sections;
}

function section(code: string): Section {
  const pieces: Piece[] = [];
  let percent = 0;
  let date = false;
  let color: string | undefined;
  const say = (text: string) => {
    const end = pieces.at(-1);
    if (end?.kind === "text") end.text += text;
    else pieces.push({ kind: "text", text });
  };
  for (const m of code.replace(/general/gi, "@").matchAll(PIECE)) {
    const [all, quoted, escaped, bracket, when, digits, other] = m;
    if (quoted !== undefined) say(quoted);
    else if (escaped !== undefined) say(escaped);
    else if (all[0] === "_") say(" ");
    else if (all[0] === "*") continue;
    else if (bracket !== undefined) {
      if (/^(black|blue|cyan|green|magenta|red|white|yellow)$/i.test(bracket))
        color = bracket.toLowerCase();
      // [$€-407] is a currency with a place, [h] hours past a day
      else if (bracket[0] === "$") say(bracket.slice(1).split("-")[0]!);
      else if (/^[hms]+$/i.test(bracket)) {
        date = true;
        pieces.push({ kind: "date", code: `[${bracket[0]!.toLowerCase()}]` });
      }
    } else if (when) {
      date = true;
      pieces.push({ kind: "date", code: /^[AP]/i.test(when) ? "ap" : when.toLowerCase() });
    } else if (digits) {
      const [, mantissa, exp = "", past] = /^(.*?)(E.*?)?(,*)$/i.exec(digits)!;
      const [whole = "", decimals = ""] = mantissa!.split(".");
      const trail = past!.length;
      pieces.push({
        kind: "digits",
        whole: whole.replaceAll(",", ""),
        decimals,
        exp,
        commas: whole.includes(","),
        scale: trail,
      });
    } else {
      if (other === "%") percent++;
      say(other === "@" ? "\u0001" : other!);
    }
  }
  // m after hours or before seconds is minutes
  const dates = pieces.filter((p) => p.kind === "date");
  dates.forEach((p, i) => {
    if (
      /^mm?$/.test(p.code) &&
      (/h/.test(dates[i - 1]?.code ?? "") || /s/.test(dates[i + 1]?.code ?? ""))
    )
      p.code = p.code.length > 1 ? "nn" : "n";
  });
  return { pieces, percent, date, ...(color && { color }) };
}

export const isDate = (code: string | undefined) => !!code && compile(code)[0]!.date;
export const isPercent = (code: string | undefined) => !!code && compile(code)[0]!.percent > 0;

// without a format: as short as it can be said, to eleven digits
export function plain(v: number): string {
  if (Number.isInteger(v) && Math.abs(v) < 1e15) return String(v);
  const size = Math.abs(v);
  if (size >= 1e15 || size < 1e-9)
    return v
      .toExponential(5)
      .replace(/\.?0+e/, "e")
      .replace("e", "E");
  return String(Number(v.toPrecision(11)));
}

const PLAIN = /^general$/i;
export function written(v: number, code?: string): { text: string; color?: string } {
  if (!code || PLAIN.test(code)) return { text: plain(v) };
  const all = compile(code);
  const pick = v < 0 && all[1]?.pieces.length ? 1 : v === 0 && all[2] ? 2 : 0;
  const s = all[pick]!;
  if (s.date) return v < 0 ? { text: plain(v) } : { text: when(v, s) };
  // a section of its own for minus says how minus looks
  const size = (pick === 1 ? Math.abs(v) : v) * 100 ** s.percent;
  let minus = false;
  let text = s.pieces
    .map((p) => {
      if (p.kind === "text") return p.text.replace("\u0001", plain(v));
      if (p.kind !== "digits") return "";
      const said = digits(Math.abs(size), p);
      minus ||= size < 0 && /[1-9]/.test(said);
      return said;
    })
    .join("");
  if (minus) text = `-${text}`;
  return { text, ...(s.color && { color: s.color }) };
}

function digits(size: number, p: Extract<Piece, { kind: "digits" }>): string {
  const v = size / 1000 ** p.scale;
  if (p.exp) {
    const [m, e] = v.toExponential(p.decimals.length).split("e") as [string, string];
    const zeros = p.exp.replace(/\D/g, "").length;
    const sign = e[0] === "-" ? "-" : p.exp.includes("+") ? "+" : "";
    return `${m}E${sign}${e.slice(1).padStart(zeros, "0")}`;
  }
  const most = p.decimals.length;
  const least = p.decimals.replace(/#+$/, "").length;
  // toFixed gives up on powers of ten beyond 1e21
  const [whole = "0", raw = ""] = (
    v < 1e21 ? rounded(v, most) : String(BigInt(Math.round(v)))
  ).split(".");
  let decimals = raw;
  while (decimals.length > least && decimals.endsWith("0")) decimals = decimals.slice(0, -1);
  const need = p.whole.replace(/[^0]/g, "").length;
  let front = whole === "0" && !need ? "" : whole.padStart(need, "0");
  if (p.commas) front = front.replace(/\B(?=(\d{3})+$)/g, ",");
  return front + (decimals && `.${decimals}`);
}
// 1.005 is a hair under itself in binary; people expect 1.01
function rounded(v: number, n: number): string {
  const s = String(Number(v.toPrecision(15)));
  if (v > 1e15 || s.includes("e")) return v.toFixed(n);
  return Number(`${Math.round(Number(`${s}e${n}`))}e-${n}`).toFixed(n);
}

function when(v: number, s: Section): string {
  const d = dateOf(v);
  const half = s.pieces.some((p) => p.kind === "date" && p.code === "ap");
  const h = d.getUTCHours();
  const two = (n: number) => String(n).padStart(2, "0");
  const say = (code: string): string => {
    const pair = (n: number) => (code.length > 1 ? two(n) : String(n));
    if (code === "ap") return h < 12 ? "AM" : "PM";
    if (code === "[h]") return String(Math.floor(v * 24 + 1e-9));
    if (code === "[m]") return String(Math.floor(v * 1440 + 1e-7));
    if (code === "[s]") return String(Math.round(v * 86400));
    if (code[0] === "y")
      return code.length > 2 ? String(d.getUTCFullYear()) : two(d.getUTCFullYear() % 100);
    if (code[0] === "h") return pair(half ? h % 12 || 12 : h);
    if (code[0] === "n") return pair(d.getUTCMinutes());
    if (code[0] === "s") return pair(d.getUTCSeconds());
    const day = code[0] === "d";
    if (code.length < 3) return pair(day ? d.getUTCDate() : d.getUTCMonth() + 1);
    const word = day ? DAYS[d.getUTCDay()]! : MONTHS[d.getUTCMonth()]!;
    return code.length === 3 ? word.slice(0, 3) : code.length === 5 ? word[0]! : word;
  };
  return s.pieces
    .map((p) => (p.kind === "date" ? say(p.code) : p.kind === "text" ? p.text : ""))
    .join("");
}

// one decimal more or fewer in every section
export function decimals(code: string | undefined, by: 1 | -1, sample = 0): string {
  if (!code || PLAIN.test(code)) {
    const has = plain(sample).split(".")[1]?.length ?? 0;
    const n = Math.max(0, has + by);
    return n ? `0.${"0".repeat(n)}` : "0";
  }
  const PLACES = /("[^"]*"|\[[^\]]*\]|E[+-]0+)|([#0?](?:[#0?,]*[#0?])?)(\.[#0?]+)?/g;
  return code.replace(PLACES, (all, skip, whole, dec = "") => {
    if (skip) return all;
    const n = Math.max(0, (dec.length || 1) - 1 + by);
    return n ? `${whole}.${"0".repeat(n)}` : whole;
  });
}
