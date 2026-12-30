import { expect, it } from "vitest";
import {
  addChart,
  chartData,
  choices,
  copySheet,
  filterBy,
  hide,
  insert,
  merge,
  move,
  moveSheet,
  readCsv,
  remove,
  rename,
  resize,
  setFilter,
  setTable,
  sort,
  writeCsv,
} from "../src";
import { at, made, shown } from "./make";

it("adds, deletes and moves rows under formulas, merges and tables", () => {
  const { book, sheet } = made([["1"], ["2"], ["3"], ["4"], ["=SUM(A1:A4)"]]);
  merge(book, sheet, at("C2:D3"));
  setTable(book, sheet, at("A1:A4"), "plain");
  insert(book, sheet, "rows", 2, 1);
  expect(sheet.input(5, 0)).toBe("=SUM(A1:A5)");
  expect(sheet.merges[0]).toMatchObject(at("C2:D4"));
  expect(sheet.tables[0]).toMatchObject(at("A1:A5"));
  remove(book, sheet, "rows", 4, 1);
  expect(sheet.input(4, 0)).toBe("=SUM(A1:A4)");
  // the first row goes to the end, out of the sum
  move(book, sheet, "rows", 0, 1, 5);
  expect(shown(sheet, "A1:A5").flat()).toEqual(["2", "", "3", "=SUM(A1:A3)", "1"]);
  book.history.undo();
  // the last one goes up, still inside
  move(book, sheet, "rows", 3, 1, 1);
  expect(shown(sheet, "A1:A5").flat()).toEqual(["1", "3", "2", "", "=SUM(A1:A4)"]);
  move(book, sheet, "cols", 0, 1, 3);
  expect(sheet.input(4, 2)).toBe("=SUM(C1:C4)");
});

it("sorts whole rows with what they read, empty ones last", () => {
  const { book, sheet } = made([
    ["b", "2", "=B1*2"],
    ["", "9", "=B2*2"],
    ["a10", "1", "=B3*2"],
    ["a9", "3", "=B4*2"],
  ]);
  expect(sort(book, sheet, at("A1:C4"), [{ c: 0 }])).toEqual({ ok: true });
  expect(shown(sheet, "A1:C4")).toEqual([
    ["a9", "3", "=B1*2"],
    ["a10", "1", "=B2*2"],
    ["b", "2", "=B3*2"],
    ["", "9", "=B4*2"],
  ]);
  sort(book, sheet, at("A1:C4"), [{ c: 0, down: true }]);
  expect(shown(sheet, "A1:A4").flat()).toEqual(["b", "a10", "a9", ""]);
  merge(book, sheet, at("A1:B1"));
  expect(sort(book, sheet, at("A1:C4"), [{ c: 0 }]).ok).toBe(false);
});

it("filters rows away and measures what is left", () => {
  const { book, sheet } = made([
    ["Name", "Qty"],
    ["a", "1"],
    ["b", "5"],
    ["a", "9"],
  ]);
  setFilter(book, sheet, at("A1:B4"));
  expect(choices(sheet, 0)).toEqual(["a", "b"]);
  filterBy(book, sheet, 0, { not: ["b"] });
  expect(sheet.rowTrack.sizeOf(2)).toBe(0);
  expect(sheet.rowTrack.start(4)).toBe(3 * 24);
  filterBy(book, sheet, 1, { test: { how: "more", to: "4" } });
  expect([1, 2, 3].map((r) => sheet.rowTrack.sizeOf(r))).toEqual([0, 0, 24]);
  expect(sheet.rowTrack.find(30)).toBe(3);
  expect(sheet.rowTrack.next(0, 1)).toBe(3);
  filterBy(book, sheet, 1, null);
  setFilter(book, sheet, null);
  resize(book, sheet, "rows", [[1, 60]]);
  hide(book, sheet, "rows", 2, 1, true);
  expect(sheet.rowTrack.start(4)).toBe(24 + 60 + 0 + 24);
  hide(book, sheet, "rows", 1, 3, false);
  expect(sheet.rowTrack.start(4)).toBe(24 + 60 + 24 + 24);
});

it("reads the numbers of a chart", () => {
  const { book, sheet } = made([
    ["Month", "Sold", "Back"],
    ["Jan", "$5", "1"],
    ["Feb", "$7", ""],
  ]);
  const id = addChart(book, sheet, { type: "columns", range: at("A1:C3"), x: 250, y: 30 });
  const spec = sheet.charts[0]!;
  expect(spec).toMatchObject({ id, head: true, names: true, col: "2", dx: 42, row: "1", dy: 6 });
  expect(chartData(sheet, spec)).toEqual({
    cols: [1, 2],
    labels: ["Jan", "Feb"],
    series: [
      { name: "Sold", values: [5, 7] },
      { name: "Back", values: [1, null] },
    ],
    xs: null,
    format: '"$"#,##0',
  });
  const dots = { ...spec, type: "scatter", range: sheet.keep(at("B1:C3")) } as const;
  expect(chartData(sheet, dots)?.xs).toEqual([5, 7]);
});

it("renames, copies and reorders sheets", () => {
  const { book, sheet } = made([["1", "=A1"]]);
  const two = book.sheet(copySheet(book, sheet))!;
  expect(two.name).toBe("Plan 2");
  expect(shown(two, "A1:B1")).toEqual([["1", "=A1"]]);
  expect(rename(book, two, "plan")).toBe("Another sheet has this name.");
  expect(rename(book, two, "Costs")).toBeNull();
  moveSheet(book, two, 0);
  expect(book.sheets.map((s) => s.name)).toEqual(["Costs", "Plan"]);
  book.history.undo();
  book.history.undo();
  book.history.undo();
  expect(book.sheets.map((s) => s.name)).toEqual(["Plan"]);
});

it("reads and writes csv", () => {
  const rows = [
    ["a", 'say "hi"', "1,5"],
    ["two\nlines", "", ""],
  ];
  expect(readCsv(writeCsv(rows))).toEqual(rows);
  expect(readCsv("\uFEFFa;b\r\n1,5;2\r\n")).toEqual([
    ["a", "b"],
    ["1,5", "2"],
  ]);
  expect(readCsv('x\t"a\tb"\ny\t', "\t")).toEqual([
    ["x", "a\tb"],
    ["y", ""],
  ]);
});
