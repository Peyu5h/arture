import * as Y from "yjs";
import { Book, readRef, refRect, type Sheet, type } from "../src";

export const at = (name: string) => refRect(readRef(name)!);
// a sheet with rows of typed words from A1
export function made(rows: (string | number)[][] = [], size = { rows: 100_000, cols: 200 }) {
  const doc = new Y.Doc();
  const book = new Book(doc, size);
  const sheet = book.sheet(book.addSheet("Plan"))!;
  type(
    book,
    sheet,
    rows.flatMap((row, r) => row.map((v, c) => ({ r, c, text: String(v) }))),
  );
  book.history.clear();
  return { doc, book, sheet };
}
// an area as it would be opened, cell by cell
export function shown(sheet: Sheet, name: string): string[][] {
  const b = at(name);
  return Array.from({ length: b.r1 - b.r0 + 1 }, (_, r) =>
    Array.from({ length: b.c1 - b.c0 + 1 }, (_, c) => sheet.input(b.r0 + r, b.c0 + c)),
  );
}
