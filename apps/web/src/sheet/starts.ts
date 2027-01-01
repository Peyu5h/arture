import { applyBatch, type Book, removeSheet } from "@arture/sheet";
import { FILES } from "./starters";

// adds the sheets of a ready file. the first of them, or nothing for a name it does not know
export function begin(book: Book, start: string) {
  const pages = Object.hasOwn(FILES, start) ? FILES[start]!() : [];
  return book.edit(() => {
    let first: string | undefined;
    // a name that is taken gets a number, also where formulas read it
    const named: [was: string, is: string][] = [];
    for (const { sheet: name, writes = [], ...page } of pages) {
      const sheet = book.freeName(name);
      named.push([`'${name}'!`, `'${sheet}'!`]);
      const rows = named.reduce((t, [a, b]) => t.replaceAll(a, b), JSON.stringify(writes));
      const batch = { ...page, label: name, sheet, make: true, writes: JSON.parse(rows) };
      const done = applyBatch(book, batch);
      if (!done.ok) throw new Error(`${name}: ${done.error}`);
      first ??= book.idOf(sheet);
    }
    return first;
  });
}

// the same in a file that is open: its one empty sheet makes room
export function beginHere(book: Book, start: string) {
  const [only, another] = book.sheets;
  return book.edit(() => {
    const first = begin(book, start);
    if (first && only && !another && !only.used.rows) removeSheet(book, only);
    return first;
  });
}
