import { cellName, colName, type Rect } from "../a1";
import type { Book } from "../book";
import { dateOf, serial } from "../dates";
import type { Value } from "../input";
import { isDate } from "../number";
import type { Sheet } from "../sheet";
import { FORMATS, type StylePatch } from "../style";
import { compare, setTable } from "./area";
import { freeze } from "./axis";
import { type Entry, type } from "./cells";
import { restyle } from "./looks";

export const TALLIES = {
  sum: "Sum",
  count: "Count",
  average: "Average",
  most: "Highest",
  least: "Lowest",
} as const;
export type Tally = keyof typeof TALLIES;
export type Per = "month" | "year";
export type SummarySpec = {
  // columns: whose values get a row each, a column each, and which numbers are worked with
  rows: number;
  cols?: number;
  value?: number;
  how: Tally;
  // dates of a month or a year stand together
  per?: Per;
};

const MOST = { rows: 1000, cols: 60 };
const EACH = { sum: "SUMIFS", average: "AVERAGEIFS", most: "MAXIFS", least: "MINIFS" } as const;
const ALL = { sum: "SUM", average: "AVERAGE", most: "MAX", least: "MIN" } as const;
const fail = (error: string) => ({ ok: false as const, error });

// an area whose first row holds names, added up by what is in one or two of its columns. it is
// written as formulas on a sheet of its own, so it follows when the numbers change
export function summarize(book: Book, from: Sheet, at: Rect, spec: SummarySpec, as?: string) {
  // whole columns are only as long as what is in them
  const b = from.trimmed(at);
  if (!b) return fail("there is nothing in it");
  const { rows, cols, value, how, per } = spec;
  if (value === undefined && how !== "count") return fail("say which numbers to work with");
  const down = keysOf(from, b, rows, per);
  const wide = cols === undefined ? null : keysOf(from, b, cols, per);
  if (!down.length || !(wide?.length ?? 1)) return fail("there is nothing to group by");
  if (down.length > MOST.rows || (wide?.length ?? 0) > MOST.cols)
    return fail(`it would be more than ${MOST.rows} rows or ${MOST.cols} columns`);

  const head = wide ? 1 : 0;
  const first = head + 1;
  const end = first + down.length;
  const right = wide ? wide.length + 1 : 1;
  const title = [TALLIES[how], value !== undefined && how !== "count" && named(from, b, value)];
  const ask = asker(from, b, spec);
  const row = (r: number) => ({ c: rows, at: `$A${r + 1}` });
  const col = (c: number) =>
    wide && c < right ? { c: cols!, at: `${colName(c)}$${head + 1}` } : null;

  const entries: Entry[] = [
    { r: head, c: 0, text: named(from, b, rows) },
    { r: 0, c: wide ? 0 : 1, text: title.filter(Boolean).join(" of ") },
    ...(wide ? [{ r: head, c: right, text: "Total" }] : []),
    { r: end, c: 0, text: "Total" },
  ];
  for (let c = 1; c <= right; c++) {
    for (let r = first; r < end; r++) entries.push({ r, c, text: ask([row(r), col(c)]) });
    const above = `${cellName({ r: first, c })}:${cellName({ r: end - 1, c })}`;
    entries.push({ r: end, c, text: how === "count" ? `=SUM(${above})` : ask([null, col(c)]) });
  }

  return book.edit(() => {
    const to = book.sheet(book.addSheet(freeName(book, `${named(from, b, rows)} summary`)))!;
    const look = (r0: number, r1: number, c0: number, c1: number, style: StylePatch) =>
      restyle(book, to, [{ r0, r1, c0, c1 }], style);
    const code = (c: number) => from.style(b.r0 + 1, c).format ?? null;
    const keyed = (c: number) =>
      per && isDate(code(c) ?? undefined) ? (per === "year" ? "yyyy" : "mmm yyyy") : code(c);
    look(first, end - 1, 0, 0, { format: keyed(rows), align: "left" });
    if (cols !== undefined) look(head, head, 1, right - 1, { format: keyed(cols) });
    look(first, end, 1, right, { format: how === "count" ? FORMATS.whole : code(value!) });
    type(book, to, entries);
    // as they are, since typing 007 or 5% again would make something else of it
    const set = (r: number, c: number, v: Value) => to.cells.set(to.rows.id(r), to.cols.id(c), v);
    for (const [i, v] of down.entries()) set(first + i, 0, v);
    for (const [i, v] of (wide ?? []).entries()) set(head, i + 1, v);
    to.forget();
    setTable(book, to, { r0: head, r1: end, c0: 0, c1: right }, "plain");
    look(0, head, 0, right, { bold: true });
    look(head, head, 1, right, { align: "right" });
    look(end, end, 0, right, { bold: true, top: { w: "thin" } });
    freeze(book, to, "rows", first);
    return { ok: true as const, sheet: to.id, area: { r0: 0, c0: 0, r1: end, c1: right } };
  }, as);
}

const named = (s: Sheet, b: Rect, c: number) => s.text(b.r0, c).trim() || colName(c);
function freeName(book: Book, want: string) {
  const said = want.replace(/[[\]*?/\\:']/g, " ").trim();
  const clean = said.slice(0, 28) || "Summary";
  let name = clean;
  for (let i = 2; book.idOf(name); i++) name = `${clean} ${i}`;
  return name;
}

type Same = { c: number; at: string } | null;
// writes the formula for the rows of the area that have what stands in some cells
function asker(from: Sheet, b: Rect, { how, value, per }: SummarySpec) {
  const place = `'${from.name.replaceAll("'", "''")}'!`;
  const all = (c: number) => `${place}$${colName(c)}$${b.r0 + 2}:$${colName(c)}$${b.r1 + 1}`;
  const same = ({ c, at }: NonNullable<Same>) =>
    per && isDate(from.style(b.r0 + 1, c).format)
      ? `${all(c)},">="&${at},${all(c)},"<"&EDATE(${at},${per === "year" ? 12 : 1})`
      : `${all(c)},${at}`;
  return (which: Same[]) => {
    const on = which.flatMap((w) => (w ? [same(w)] : [])).join(",");
    if (how === "count" || value === undefined) return `=COUNTIFS(${on})`;
    if (!on) return `=${ALL[how]}(${all(value)})`;
    const formula = `${EACH[how]}(${all(value)},${on})`;
    // a pair that never comes up has no average
    return how === "average" ? `=IFERROR(${formula},"")` : `=${formula}`;
  };
}

// every different value of a column once, in order
function keysOf(s: Sheet, b: Rect, c: number, per?: Per): Value[] {
  const group = isDate(s.style(b.r0 + 1, c).format) ? per : undefined;
  const seen = new Map<Value, Value>();
  for (let r = b.r0 + 1; r <= b.r1; r++) {
    const v = s.value(r, c);
    if (v === undefined || v === null || v === "" || typeof v === "object") continue;
    const key = group && typeof v === "number" ? startOf(v, group) : v;
    // the same words in other letters are one, as they are to the formulas
    const id = typeof key === "string" ? key.toLowerCase() : key;
    if (!seen.has(id)) seen.set(id, key);
  }
  return [...seen.values()].sort((x, y) => compare(x, y));
}
function startOf(v: number, per: Per) {
  const d = dateOf(v);
  return serial(d.getUTCFullYear(), per === "year" ? 1 : d.getUTCMonth() + 1, 1);
}
