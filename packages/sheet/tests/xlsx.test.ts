import { readFileSync, writeFileSync } from "node:fs";
import { unzipSync } from "fflate";
import { describe, expect, it } from "vitest";
import * as Y from "yjs";
import {
  addChart,
  Book,
  border,
  CHART_TYPES,
  chartData,
  freeze,
  hide,
  merge,
  resize,
  restyle,
  setFilter,
  setTable,
  type,
} from "../src";
import { readXlsx, writeXlsx } from "../src/xlsx";
import { at, made, shown } from "./make";

const open = (bytes: Uint8Array) => {
  const book = new Book(new Y.Doc());
  return { book, told: readXlsx(bytes, book) };
};
const file = (name: string) => new Uint8Array(readFileSync(`${import.meta.dirname}/files/${name}`));

describe("a file from another program", () => {
  const { book, told } = open(file("stock.xlsx"));
  const [first, second, hidden] = book.sheets;
  const s = first!;

  it("brings values, formulas and what they came to", () => {
    expect(book.sheets.map((x) => x.name)).toEqual(["Stock list", "Second one", "Hidden"]);
    expect(hidden!.hidden).toBe(true);
    expect(shown(s, "A2:D4")).toEqual([
      ["Clay pots", "12.5", "40", "=B2*C2"],
      ["Seed trays", "3.2", "125", "=B3*C3"],
      ["Watering cans", "18", "22", "=B4*C4"],
    ]);
    expect(s.input(5, 3)).toBe("=SUM(D2:D4)");
    expect(s.input(8, 3)).toBe("='Second one'!A1");
    expect([s.content(1, 6), s.content(2, 6), s.content(1, 7)]).toEqual([true, false, "007"]);
    expect(second!.content(0, 1)).toBe("multi\nline");
    expect(told).toEqual({ frozen: 0, lost: [] });
  });

  it("brings a chart, without the column it does not draw", () => {
    const [chart] = s.charts;
    expect(chart).toMatchObject({ type: "columns", title: "Counts", head: true, names: true });
    expect(chartData(s, chart!)).toMatchObject({
      labels: ["Clay pots", "Seed trays"],
      series: [{ name: "Count", values: [40, 125] }],
    });
  });

  it("brings dates to the minute, money and percents", () => {
    expect([s.text(1, 4), s.text(2, 4)]).toEqual(["5 Jan 2026", "2026-02-06 14:30"]);
    expect([s.text(1, 1), s.text(1, 5)]).toEqual(["$12.50", "25%"]);
  });

  it("brings looks, sizes, frozen rows and merged cells", () => {
    expect(s.style(0, 0)).toMatchObject({
      bold: true,
      color: "#ffffff",
      fill: "#264653",
      align: "center",
      valign: "middle",
      wrap: true,
      size: 15,
    });
    expect(s.style(1, 0)).toMatchObject({ italic: true, underline: true, strike: true });
    expect(s.style(2, 0).fill).toBe("#b9cde5");
    expect(s.style(3, 0).fill).toBe("#ffff00");
    expect(s.style(2, 1)).toMatchObject({
      left: { w: "thin", c: "#ff0000" },
      bottom: { w: "double" },
    });
    expect(s.colTrack.sizeOf(0)).toBe(168);
    expect([s.colTrack.sizeOf(6), s.rowTrack.sizeOf(3), s.rowTrack.sizeOf(0)]).toEqual([0, 0, 40]);
    expect(s.frozen).toEqual({ r: 1, c: 1 });
    expect(s.merges[0]).toMatchObject({ r0: 7, r1: 8, c0: 0, c1: 1 });
    expect(s.filter).toMatchObject({ r0: 0, r1: 3, c0: 0, c1: 7 });
  });
});

it("says what is wrong with a file it cannot open", () => {
  expect(() => open(new Uint8Array([0xd0, 0xcf, 0x11, 0xe0]))).toThrow(/older or locked/);
  expect(() => open(new TextEncoder().encode("hello"))).toThrow(/not an Excel file/);
});

describe("a file written here", () => {
  const { book, sheet } = made([
    ["Item", "Price", "Count", "Total", "Made"],
    ["Pots & pans", "$12.50", "40", "=B2*C2", "2026-01-05 14:30"],
    ["Trays <big>", "$3.20", "125", "=B3*C3", "2026-02-06"],
    ["  Cans\nlarge ", "$18", "22", "=B4*C4", "2026-03-07"],
    ["All", "", "", "=SUM(D2:D4)", "=UNIQUE(C2:C4)"],
  ]);
  const other = book.sheet(book.addSheet("Bob's list"))!;
  type(book, other, [{ r: 0, c: 0, text: "=Plan!D5" }]);
  restyle(book, sheet, [at("A1:E1")], { bold: true, fill: "#264653", color: "#ffffff" });
  restyle(book, sheet, [at("G:G")], { format: "0%" });
  restyle(book, sheet, [at("9:9")], { italic: true });
  border(book, sheet, at("A1:E4"), "outer", { w: "double", c: "#ff0000" });
  resize(book, sheet, "cols", [[0, 180]]);
  hide(book, sheet, "cols", 7, 1, true);
  freeze(book, sheet, "rows", 1);
  merge(book, sheet, at("A7:C7"));
  setTable(book, sheet, at("A1:E4"), "blue");
  setFilter(book, sheet, at("A1:E4"));
  for (const [i, type] of CHART_TYPES.entries())
    addChart(book, sheet, {
      type,
      range: at("A1:C4"),
      x: 700 + 500 * (i % 3),
      y: 20 + 320 * (i > 2 ? 1 : 0),
    });
  sheet.results.set(sheet.key(1, 3), 500);
  sheet.results.set(sheet.key(4, 4), 40);
  sheet.spills.set(sheet.key(5, 4), 125);
  const bytes = writeXlsx(book);
  const back = open(bytes);
  const s = back.book.sheets[0]!;

  it("says the same when it is opened again", () => {
    expect(back.told).toEqual({ frozen: 0, lost: [] });
    expect(back.book.sheets.map((x) => x.name)).toEqual(["Plan", "Bob's list"]);
    expect(shown(s, "A1:E5")).toEqual(shown(sheet, "A1:E5"));
    expect(back.book.sheets[1]!.input(0, 0)).toBe("=Plan!D5");
    expect(s.value(1, 3)).toBe(500);
    for (let r = 0; r < 10; r++)
      for (let c = 0; c < 8; c++) expect(s.style(r, c), `${r} ${c}`).toEqual(sheet.style(r, c));
    expect([0, 1, 7].map((c) => s.colTrack.sizeOf(c))).toEqual([180, 104, 0]);
    expect([s.frozen, s.merges.length, s.filter?.r1]).toEqual([{ r: 1, c: 0 }, 1, 3]);
    expect(s.tables[0]).toMatchObject({ ...at("A1:E4"), tone: "blue" });
  });

  it("keeps every kind of chart", () => {
    expect(s.charts.map((c) => c.type)).toEqual(CHART_TYPES);
    s.charts.forEach((c, i) => {
      expect(chartData(s, c)).toEqual(chartData(sheet, sheet.charts[i]!));
      expect(c).toMatchObject({ w: 480, h: 300 });
    });
  });

  it("writes newer functions the way excel knows them", () => {
    const xml = new TextDecoder().decode(unzipSync(bytes)["xl/worksheets/sheet1.xml"]);
    expect(xml).toContain('<f t="array" ref="E5:E6">_xlfn.UNIQUE(C2:C4)</f>');
    if (process.env.XLSX_OUT) writeFileSync(process.env.XLSX_OUT, bytes);
  });
});
