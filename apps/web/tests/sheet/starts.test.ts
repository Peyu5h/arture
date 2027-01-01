import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { Book, isFormula } from "@arture/sheet";
import { startersOf } from "@arture/templates/starters";
import { initSync, Model } from "@ironcalc/wasm";
import { beforeAll, expect, it } from "vitest";
import * as Y from "yjs";
import { SHEET_STARTS } from "@/sheet/start-list";
import { FILES } from "@/sheet/starters";
import { begin, beginHere } from "@/sheet/starts";

beforeAll(() => {
  const at = createRequire(import.meta.url).resolve("@ironcalc/wasm/wasm_bg.wasm");
  initSync({ module: readFileSync(at) });
});
const made = (id: string) => {
  const book = new Book(new Y.Doc());
  begin(book, id);
  return book;
};
// every formula of a book with what comes out of it
function worked(book: Book) {
  const model = new Model("book", "en", "UTC", "en");
  const all = book.sheets;
  for (const s of all.slice(1)) model.newSheet();
  for (const [i, s] of all.entries()) model.renameSheet(i, s.name);
  const formulas: [sheet: number, r: number, c: number][] = [];
  all.forEach((s, i) => {
    s.cells.each((row, col, v) => {
      const [r, c] = [s.rows.index(row), s.cols.index(col)];
      const text = isFormula(v) ? s.input(r, c) : typeof v === "string" ? `'${v}` : `${v}`;
      model.setUserInput(i, r + 1, c + 1, typeof v === "boolean" ? text.toUpperCase() : text);
      if (isFormula(v)) formulas.push([i, r, c]);
    });
  });
  model.evaluate();
  const out = new Map(
    formulas.map(([i, r, c]) => [
      `${all[i]!.name}!${String.fromCharCode(65 + c)}${r + 1}`,
      model.getFormattedCellValue(i, r + 1, c + 1),
    ]),
  );
  model.free();
  return out;
}

it("has a file behind every name of the library and the dashboard", () => {
  const names = startersOf("sheet").map((s) => s.id);
  expect(names.toSorted()).toEqual(Object.keys(FILES).toSorted());
  expect(names).toEqual(expect.arrayContaining(SHEET_STARTS.map((s) => s.id).slice(1)));
});

it.each(Object.keys(FILES))("%s works itself out without a mistake", (id) => {
  const out = worked(made(id));
  expect([...out].filter(([, v]) => v.startsWith("#"))).toEqual([]);
});

it("goes into a file that is empty, and beside what one holds", () => {
  const book = new Book(new Y.Doc());
  book.addSheet("Sheet 1");
  beginHere(book, "budget");
  beginHere(book, "budget");
  expect(book.sheets.map((s) => s.name)).toEqual(["Budget", "Budget 2"]);
  expect(beginHere(book, "nothing")).toBeUndefined();
  book.history.undo();
  book.history.undo();
  expect(book.sheets.map((s) => s.name)).toEqual(["Sheet 1"]);
});

it("reads its own sheets also where a name was taken", () => {
  const book = new Book(new Y.Doc());
  begin(book, "pricing");
  const names = book.sheets.map((s) => s.name);
  begin(book, "pricing");
  const second = [...worked(book)].filter(([at]) => !names.some((n) => at.startsWith(`${n}!`)));
  expect(second.length).toBeGreaterThan(0);
  expect(second.filter(([, v]) => v.startsWith("#"))).toEqual([]);
});
