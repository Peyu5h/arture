import type { Rect } from "../a1";
import { scan } from "../a1";
import type { Book } from "../book";
import { partsOf, toKept } from "../formula";
import { orderOf, readInput } from "../input";
import type { Content, Sheet } from "../sheet";
import { FORMATS } from "../style";
import { restyle } from "./looks";

export type Entry = { r: number; c: number; text: string };

// a formula the way it is kept: names in capitals, brackets closed
export function tidy(text: string): string {
  let open = 0;
  const parts = scan(text).map((t) => {
    if (t.text === "(") open++;
    else if (t.text === ")") open--;
    return t.kind === "call" ? t.text.toUpperCase() : t.text;
  });
  return parts.join("").trimEnd() + ")".repeat(Math.max(0, open));
}

// what people type, into the cells they typed it in. a cell without a format takes the one
// that was typed: $5, 12%, 2026-01-05
export function type(book: Book, sheet: Sheet, entries: Iterable<Entry>) {
  book.edit(() => {
    for (const { r, c, text } of entries) {
      const { format } = sheet.style(r, c);
      const typed = readInput(text, format);
      const v = typed.value;
      const formula = typeof v === "object" && v !== null;
      const content = formula ? { f: toKept(tidy(v.f), sheet.id, book) } : v;
      sheet.cells.set(sheet.rows.id(r), sheet.cols.id(c), content);
      const fresh = format
        ? undefined
        : formula
          ? taken(book, sheet, content as { f: string })
          : typed.format;
      if (fresh) restyle(book, sheet, [{ r0: r, r1: r, c0: c, c1: c }], { format: fresh });
    }
  });
}

const DATES = /^(TODAY|DATE|EDATE|EOMONTH|WORKDAY|WORKDAY\.INTL|DATEVALUE)$/;
const BARE =
  /^(COUNT\w*|ROWS?|COLUMNS?|MATCH|XMATCH|LEN|YEAR|MONTH|DAY|DAYS|WEEKDAY|HOUR|MINUTE|SECOND|FIND|SEARCH|RANK\S*|SIGN|IS\w+|DATEDIF|NETWORKDAYS\S*|CORREL|TEXT)$/;
// a sum of money is money: the format of the first cell a formula reads
function taken(book: Book, sheet: Sheet, { f }: { f: string }): string | undefined {
  const parts = partsOf(f, sheet.id, book);
  const calls = scan(typeof parts[0] === "string" ? parts[0] : "").filter((t) => t.kind === "call");
  const first = calls[0]?.text ?? "";
  if (first === "NOW") return FORMATS.datetime;
  if (DATES.test(first)) return FORMATS.date;
  if (BARE.test(first)) return undefined;
  for (const p of parts) {
    if (typeof p === "string" || "lost" in p) continue;
    const { a } = p.ref;
    const format = book.sheet(p.sheet)?.style(a.r ?? 1, a.c ?? 0).format;
    return format === "@" ? undefined : format;
  }
  return undefined;
}

export function put(
  sheet: Sheet,
  at: Rect,
  read: (r: number, c: number) => Content | null | undefined,
) {
  sheet.cells.fill(sheet.rows.spans(at.r0, at.r1 - at.r0 + 1), colsOf(sheet, at), read);
}
export const colsOf = (sheet: Sheet, b: Rect) =>
  Array.from({ length: b.c1 - b.c0 + 1 }, (_, i) => sheet.cols.id(b.c0 + i));

export function clear(book: Book, sheet: Sheet, areas: Rect[]) {
  book.edit(() => {
    for (const b of areas) {
      const some = sheet.trimmed(b);
      if (some) put(sheet, some, () => null);
    }
  });
}

// a whole table of typed words at once, as a file brings it
export function lay(book: Book, sheet: Sheet, r0: number, c0: number, rows: string[][]) {
  const w = rows.reduce((n, r) => Math.max(n, r.length), 0);
  if (!w) return;
  const at: Rect = { r0, c0, r1: r0 + rows.length - 1, c1: c0 + w - 1 };
  const formats = new Map<number, string>();
  const names = colsOf(sheet, at);
  const spans = sheet.rows.spans(r0, rows.length);
  const orders = names.map((_, c) => orderOf(rows.map((row) => row[c] ?? "")));
  book.edit(() => {
    sheet.cells.fill(spans, names, (r, c) => {
      const text = rows[r]![c] ?? "";
      // 007 is a code, not seven, and a number this long would lose its last digits
      if (/^(0\d+|\d{16,})$/.test(text)) return text;
      const { value, format } = readInput(text, undefined, orders[c]);
      if (format) formats.set(r * w + c, format);
      return typeof value === "object" && value
        ? { f: toKept(tidy(value.f), sheet.id, book) }
        : value;
    });
    if (formats.size)
      sheet.looks.fill(spans, names, (r, c) => {
        const format = formats.get(r * w + c);
        const row = sheet.rows.id(r0 + r);
        return format ? { ...sheet.looks.get(row, names[c]!), format } : undefined;
      });
  });
}
