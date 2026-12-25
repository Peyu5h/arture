import type { Cell } from "./a1";
import type { Book } from "./book";
import { type } from "./edit/cells";
import type { Sheet } from "./sheet";

export type Query = { text: string; exact?: boolean; whole?: boolean; formulas?: boolean };

function pattern({ text, exact, whole }: Query) {
  const safe = text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return new RegExp(whole ? `^${safe}$` : safe, exact ? "gu" : "giu");
}

// row by row, as one reads
export function find(sheet: Sheet, q: Query, most = 5000): Cell[] {
  if (!q.text) return [];
  const re = pattern(q);
  const out: Cell[] = [];
  sheet.cells.each((row, col) => {
    const [r, c] = [sheet.rows.index(row), sheet.cols.index(col)];
    if (r < 0 || c < 0) return;
    re.lastIndex = 0;
    if (re.test(q.formulas ? sheet.input(r, c) : sheet.text(r, c))) out.push({ r, c });
  });
  return out.sort((a, b) => a.r - b.r || a.c - b.c).slice(0, most);
}

// in what was typed, so a result of a formula is never written over
export function replace(book: Book, sheet: Sheet, at: Cell[], q: Query, by: string): number {
  const re = pattern(q);
  const entries = at.flatMap(({ r, c }) => {
    const old = sheet.input(r, c);
    const text = old.replace(re, () => by);
    return text === old ? [] : [{ r, c, text }];
  });
  if (entries.length) type(book, sheet, entries);
  return entries.length;
}
