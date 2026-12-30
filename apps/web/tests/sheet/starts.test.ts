import { Book } from "@arture/sheet";
import { expect, it } from "vitest";
import * as Y from "yjs";
import { SHEET_STARTS } from "@/sheet/start-list";
import { begin, isSheetStart } from "@/sheet/starts";

const kinds = SHEET_STARTS.map((s) => s.id).filter(isSheetStart);

it("has something behind every start but the blank one", () => {
  expect(SHEET_STARTS.map((s) => s.id)).toEqual(["blank", ...kinds]);
});

it.each(kinds)("%s begins as one sheet with formulas and a header", (kind) => {
  const book = new Book(new Y.Doc());
  begin(book, kind);
  expect(book.sheets).toHaveLength(1);
  const sheet = book.sheets[0]!;
  const cells = Array.from({ length: 20 * 8 }, (_, i) => sheet.input((i / 8) | 0, i % 8));
  expect(cells.filter((text) => text.startsWith("=")).length).toBeGreaterThan(3);
  expect(sheet.tables).toHaveLength(1);
});
