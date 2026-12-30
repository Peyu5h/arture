import type { Cell } from "./a1";
import type { Book } from "./book";
import { type } from "./edit/cells";
import type { Sheet } from "./sheet";

export type Query = { text: string; exact?: boolean; whole?: boolean; formulas?: boolean };

function pattern({ text, exact, whole }: Query) {
  const safe = text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return new RegExp(whole ? `^${safe}$` : safe, exact ? "gu" : "giu");
}

// row by row, as one reads; stops after every few cells, so a large sheet need not hold up the page
export function* search(sheet: Sheet, q: Query): Generator<void, Cell[]> {
  const out: Cell[] = [];
  if (!q.text) return out;
  const re = pattern(q);
  for (const key of sheet.cells.map.keys()) {
    sheet.cells.eachOf(key, (row, col) => {
      const [r, c] = [sheet.rows.index(row), sheet.cols.index(col)];
      if (r < 0 || c < 0) return;
      re.lastIndex = 0;
      if (re.test(q.formulas ? sheet.input(r, c) : sheet.text(r, c))) out.push({ r, c });
    });
    yield;
  }
  return out.sort((a, b) => a.r - b.r || a.c - b.c);
}
export function find(sheet: Sheet, q: Query): Cell[] {
  const work = search(sheet, q);
  for (;;) {
    const step = work.next();
    if (step.done) return step.value;
  }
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
