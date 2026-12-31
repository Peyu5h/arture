import { expect, it } from "vitest";
import * as Y from "yjs";
import {
  applyBatch,
  Book,
  border,
  clear,
  fill,
  find,
  insert,
  lay,
  paste,
  pasteText,
  put,
  remove,
  replace,
  restyle,
  take,
  type,
} from "../src";
import { at, made, shown } from "./make";

it("types values, formats and formulas, one step back each", () => {
  const { book, sheet } = made();
  type(book, sheet, [
    { r: 0, c: 0, text: "$12.50" },
    { r: 1, c: 0, text: "=sum(a1:a1" },
  ]);
  expect(sheet.content(0, 0)).toBe(12.5);
  expect(sheet.text(0, 0)).toBe("$12.50");
  expect(sheet.input(1, 0)).toBe("=SUM(A1:A1)");
  // a sum of money is money
  expect(sheet.style(1, 0).format).toBe('"$"#,##0.00');
  expect(sheet.used).toEqual({ rows: 2, cols: 1 });
  book.history.undo();
  expect(sheet.content(0, 0)).toBeUndefined();
  expect(sheet.used).toEqual({ rows: 0, cols: 0 });
  book.history.redo();
  expect(sheet.input(1, 0)).toBe("=SUM(A1:A1)");
});

it("two people writing in different cells both keep their words", () => {
  const { doc, book, sheet } = made([["a", "b"]]);
  const other = new Y.Doc();
  Y.applyUpdate(other, Y.encodeStateAsUpdate(doc));
  const theirs = new Book(other, { rows: 100_000, cols: 200 });
  insert(theirs, theirs.sheets[0]!, "rows", 0, 1);
  type(book, sheet, [{ r: 0, c: 1, text: "=A1" }]);
  Y.applyUpdate(doc, Y.encodeStateAsUpdate(other));
  Y.applyUpdate(other, Y.encodeStateAsUpdate(doc));
  for (const s of [sheet, theirs.sheets[0]!])
    expect(shown(s, "A1:B2")).toEqual([
      ["", ""],
      ["a", "=A2"],
    ]);
});

it("lays many cells down small and still edits them one by one", () => {
  const { doc, book, sheet } = made();
  const rows = Array.from({ length: 20_000 }, (_, r) => [
    `Part ${r}`,
    String(r),
    "2026-01-05",
    "007",
  ]);
  lay(book, sheet, 0, 0, rows);
  expect(sheet.cells.map.size).toBeLessThan(400);
  expect(sheet.used).toEqual({ rows: 20_000, cols: 4 });
  expect(sheet.text(19_999, 2)).toBe("2026-01-05");
  expect(sheet.content(5, 3)).toBe("007");
  type(book, sheet, [{ r: 300, c: 1, text: "x" }]);
  clear(book, sheet, [at("B302")]);
  expect(shown(sheet, "A300:B303")).toEqual([
    ["Part 299", "299"],
    ["Part 300", "x"],
    ["Part 301", ""],
    ["Part 302", "302"],
  ]);
  let n = 0;
  sheet.cells.each(() => n++);
  expect(n).toBe(79_999);
  remove(book, sheet, "rows", 10, 19_980);
  expect(sheet.used.rows).toBe(20);
  expect(sheet.input(10, 0)).toBe("Part 19990");
  book.history.undo();
  expect(sheet.input(300, 1)).toBe("x");
  expect(Y.encodeStateAsUpdate(doc).length).toBeLessThan(3_000_000);
});

it("styles cells, columns and rows, the later winning", () => {
  const { book, sheet } = made([
    ["a", "b"],
    ["c", "d"],
  ]);
  const bold = (name: string) => sheet.style(at(name).r0, at(name).c0).bold;
  restyle(book, sheet, [at("A1")], { bold: true });
  restyle(book, sheet, [at("A:A")], { bold: true, color: "#ff0000" });
  restyle(book, sheet, [at("A2")], { bold: null });
  expect([bold("A1"), bold("A2"), bold("A900"), bold("B1")]).toEqual([
    true,
    undefined,
    true,
    undefined,
  ]);
  expect(sheet.style(1, 0)).toEqual({ color: "#ff0000" });
  restyle(book, sheet, [at("2:2")], { bold: true });
  expect([bold("A2"), bold("B2")]).toEqual([true, true]);
  restyle(book, sheet, [at("A:A")], { bold: null });
  expect([bold("A1"), bold("A2"), bold("B2"), bold("A9")]).toEqual([
    undefined,
    undefined,
    true,
    undefined,
  ]);
  restyle(book, sheet, [{ r0: 0, c0: 0, r1: 99_999, c1: 199 }], { bold: true });
  expect(bold("B77")).toBe(true);
});

it("draws borders around and between, and takes them away from both sides", () => {
  const { book, sheet } = made();
  const edge = { w: "thin" } as const;
  border(book, sheet, at("B2:C3"), "outer", edge);
  expect(sheet.style(1, 1)).toEqual({ top: edge, left: edge });
  expect(sheet.style(2, 2)).toEqual({ bottom: edge, right: edge });
  border(book, sheet, at("B4:C4"), "none", null);
  expect(sheet.style(2, 2)).toEqual({ right: edge });
});

it("fills series, words and formulas", () => {
  const { book, sheet } = made([
    ["1", "Mon", "Item 1", "=A1*$A$1", "2026-01-30", "x"],
    ["3", "Tue", "Item 2", "=A2*$A$1", "", "y"],
  ]);
  fill(book, sheet, at("A1:D2"), at("A1:D4"));
  expect(shown(sheet, "A3:D4")).toEqual([
    ["5", "Wed", "Item 3", "=A3*$A$1"],
    ["7", "Thu", "Item 4", "=A4*$A$1"],
  ]);
  fill(book, sheet, at("E1"), at("E1:E3"));
  expect(shown(sheet, "E2:E3")).toEqual([["2026-01-31"], ["2026-02-01"]]);
  fill(book, sheet, at("F1:F2"), at("F1:F5"));
  expect(shown(sheet, "F3:F5").flat()).toEqual(["x", "y", "x"]);
  fill(book, sheet, at("A3:A4"), at("A1:A4"));
  expect(shown(sheet, "A1:A2").flat()).toEqual(["1", "3"]);
  fill(book, sheet, at("A1:A2"), at("A1:A3"), true);
  expect(sheet.input(2, 0)).toBe("1");
});

it("copies with looks, repeats over a larger area and moves what is cut", () => {
  const { book, sheet } = made([
    ["1", "=A1+1"],
    ["", "=SUM(A1:B1)"],
  ]);
  restyle(book, sheet, [at("B1")], { bold: true });
  const two = book.sheet(book.addSheet("Two"))!;
  const clip = take(sheet, at("A1:B1"));
  expect(paste(book, sheet, at("D4:E5"), clip)).toEqual(at("D4:E5"));
  expect(shown(sheet, "D4:E5")).toEqual([
    ["1", "=D4+1"],
    ["1", "=D5+1"],
  ]);
  expect(sheet.style(4, 4).bold).toBe(true);
  sheet.results.set(sheet.key(0, 1), 2);
  paste(book, two, at("A1"), clip, "values");
  expect(shown(two, "A1:B1")).toEqual([["1", "2"]]);
  paste(book, two, at("C3"), take(sheet, at("A1:B1"), true));
  expect(shown(two, "C3:D3")).toEqual([["1", "=C3+1"]]);
  expect(shown(sheet, "A1:B2")).toEqual([
    ["", ""],
    ["", "=SUM(Two!C3:D3)"],
  ]);
  book.history.undo();
  expect(shown(sheet, "A1:B2")).toEqual([
    ["1", "=A1+1"],
    ["", "=SUM(A1:B1)"],
  ]);
});

it("pastes empty cells too, copied or cut", () => {
  const { book, sheet } = made([["1", "", "=A1"], ["x"]]);
  paste(book, sheet, at("A5"), take(sheet, at("A1:C2")));
  expect(shown(sheet, "A5:C6")).toEqual([
    ["1", "", "=A5"],
    ["x", "", ""],
  ]);
  const two = book.sheet(book.addSheet("Two"))!;
  paste(book, two, at("A1"), take(sheet, at("A1:C2"), true));
  expect(shown(two, "A1:C1")).toEqual([["1", "", "=A1"]]);
});

it("pastes words from elsewhere", () => {
  const { book, sheet } = made();
  pasteText(book, sheet, at("B2"), [["1", "5%"], ["x"]]);
  expect(shown(sheet, "B2:C3")).toEqual([
    ["1", "5%"],
    ["x", ""],
  ]);
  pasteText(book, sheet, at("A5:A7"), [["9"]]);
  expect(shown(sheet, "A5:A8").flat()).toEqual(["9", "9", "9", ""]);
});

it("finds and replaces", () => {
  const { book, sheet } = made([
    ["Red cup", "red"],
    ['="re"&"d"', "blue"],
  ]);
  sheet.results.set(sheet.key(1, 0), "red");
  expect(find(sheet, { text: "red" })).toHaveLength(3);
  expect(find(sheet, { text: "red", exact: true, whole: true })).toEqual([
    { r: 0, c: 1 },
    { r: 1, c: 0 },
  ]);
  expect(replace(book, sheet, find(sheet, { text: "red" }), { text: "red" }, "Green")).toBe(2);
  expect(sheet.input(0, 0)).toBe("Green cup");
});

it("a list says which way round its dates are, and keeps long numbers whole", () => {
  const { book, sheet } = made();
  lay(book, sheet, 0, 0, [["1/2/2026", "4111111111111111"], ["25/2/2026"]]);
  expect(sheet.text(0, 0)).toBe("1/2/2026");
  expect((sheet.value(1, 0) as number) - (sheet.value(0, 0) as number)).toBe(24);
  expect(sheet.value(0, 1)).toBe("4111111111111111");
});

it("edits in a row under one name are one step back", () => {
  const { book, sheet } = made();
  const put = (v: string, as?: string) =>
    book.edit(() => sheet.cells.set(sheet.rows.id(0), sheet.cols.id(0), v), as);
  put("a");
  put("ab", "title");
  put("abc", "title");
  book.history.undo();
  expect(sheet.value(0, 0)).toBe("a");
  book.history.redo();
  put("abcd", "title");
  book.history.undo();
  expect(sheet.value(0, 0)).toBe("abc");
});

it("takes a batch whole or not at all", () => {
  const { book, sheet } = made([["a"]]);
  const done = applyBatch(book, {
    label: "Add costs",
    writes: [
      {
        at: "B2",
        rows: [
          ["Rent", 900],
          ["Total", "=SUM(C2:C2)"],
          [null, true],
        ],
      },
    ],
    styles: [{ at: "B2:C2", style: { bold: true } }],
    clear: ["A1"],
  });
  expect(done).toEqual({ ok: true, written: 5, sheet: sheet.id, areas: [at("B2:C4")] });
  expect(shown(sheet, "A1:C4")).toEqual([
    ["", "", ""],
    ["", "Rent", "900"],
    ["", "Total", "=SUM(C2:C2)"],
    ["", "", "TRUE"],
  ]);
  book.history.undo();
  expect(shown(sheet, "A1:C2")).toEqual([
    ["a", "", ""],
    ["", "", ""],
  ]);
  const bad = applyBatch(book, { label: "x", writes: [{ at: "nowhere", rows: [[1]] }] });
  expect(bad).toEqual({ ok: false, error: "not a place on a sheet: nowhere" });
  expect(applyBatch(book, { label: "x", sheet: "None" }).ok).toBe(false);
});

it("pastes one value into every cell of a large area", () => {
  const { book, sheet } = made();
  const area = at("B1:B5000");
  put(sheet, area, () => 1);
  pasteText(book, sheet, area, [["7"]]);
  expect([sheet.value(0, 1), sheet.value(2500, 1), sheet.value(4999, 1)]).toEqual([7, 7, 7]);
  // beyond what is written, only the first cells there are to fill
  expect(sheet.value(5000, 1)).toBeUndefined();
});
