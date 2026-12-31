import { describe, expect, it } from "vitest";
import {
  addRule,
  Book,
  changeRule,
  clearRules,
  comparand,
  insert,
  moveRule,
  optionAt,
  painted,
  type RuleSpec,
  refused,
  setCheck,
  type When,
  without,
} from "../src";
import { readXlsx, writeXlsx } from "../src/xlsx";
import { at, made } from "./make";

const RED = { fill: "#ffcccc" };
const when = (w: When, to?: string, and?: string): RuleSpec => ({
  kind: "when",
  when: w,
  ...(to !== undefined && { to }),
  ...(and !== undefined && { and }),
  style: RED,
});
const list = [
  ["Rent", 900],
  ["Food", 320],
  ["Travel", 140],
  ["Food", -40],
  ["", ""],
];
const fresh = () => made(list);
const lit = (s: ReturnType<typeof fresh>["sheet"], c: number) =>
  [0, 1, 2, 3, 4].filter((r) => painted(s, r, c).style?.fill === RED.fill);

describe("rules that paint cells", () => {
  it.each<[When, string | undefined, string | undefined, number[]]>([
    ["more", "300", undefined, [0, 1]],
    ["less", "$0", undefined, [3]],
    ["between", "900", "140", [0, 1, 2]],
    ["is", "320", undefined, [1]],
    ["isnt", "320", undefined, [0, 2, 3]],
    ["empty", undefined, undefined, [4]],
    ["full", undefined, undefined, [0, 1, 2, 3]],
    ["top", "2", undefined, [0, 1]],
    ["bottom", "1", undefined, [3]],
    ["above", undefined, undefined, [0]],
    ["below", undefined, undefined, [1, 2, 3]],
  ])("numbers: %s %s %s", (w, to, and, rows) => {
    const { book, sheet } = fresh();
    addRule(book, sheet, at("B1:B5"), when(w, to, and));
    expect(lit(sheet, 1)).toEqual(rows);
  });
  it.each<[When, string | undefined, number[]]>([
    ["has", "OO", [1, 3]],
    ["hasnt", "oo", [0, 2]],
    ["is", "food", [1, 3]],
    ["same", undefined, [1, 3]],
  ])("words: %s %s", (w, to, rows) => {
    const { book, sheet } = fresh();
    addRule(book, sheet, at("A1:A5"), when(w, to));
    expect(lit(sheet, 0)).toEqual(rows);
  });

  it("are told again when a cell changes, and grow with rows put between", () => {
    const { book, sheet } = fresh();
    addRule(book, sheet, at("B1:B4"), when("top", "1"));
    expect(lit(sheet, 1)).toEqual([0]);
    book.edit(() => sheet.cells.set(sheet.rows.id(2), sheet.cols.id(1), 5000));
    expect(lit(sheet, 1)).toEqual([2]);
    insert(book, sheet, "rows", 1, 1);
    expect(sheet.rules[0]).toMatchObject({ r0: 0, r1: 4 });
    expect(lit(sheet, 1)).toEqual([3]);
  });

  it("the first of two wins, and they change places", () => {
    const { book, sheet } = fresh();
    addRule(book, sheet, at("B1:B4"), {
      ...when("full"),
      style: { fill: "#00ff00", bold: true },
    } as RuleSpec);
    const id = addRule(book, sheet, at("B1:B4"), when("more", "300"));
    expect(painted(sheet, 0, 1).style).toEqual({ fill: RED.fill, bold: true });
    moveRule(book, sheet, id, 1);
    expect(painted(sheet, 0, 1).style?.fill).toBe("#00ff00");
    changeRule(book, sheet, id, { rule: when("less", "0") });
    clearRules(book, sheet, at("B1"));
    expect(painted(sheet, 0, 1)).toEqual({});
    expect(painted(sheet, 1, 1).style?.fill).toBe("#00ff00");
    book.history.undo();
    expect(sheet.rules).toHaveLength(2);
  });

  it("scales go from the lowest to the highest, bars from zero", () => {
    const { book, sheet } = made([[0], [50], [100], ["x"]]);
    addRule(book, sheet, at("A1:A4"), { kind: "scale", colors: ["#000000", "#ffffff"] });
    addRule(book, sheet, at("A1:A4"), { kind: "bars", color: "#1c62c9" });
    expect([0, 1, 2, 3].map((r) => painted(sheet, r, 0).style?.fill)).toEqual([
      "#000000",
      "#808080",
      "#ffffff",
      undefined,
    ]);
    expect(painted(sheet, 1, 0).bar).toEqual({ from: 0, to: 0.5, color: "#1c62c9" });
    const other = made([[-50], [100]]);
    addRule(other.book, other.sheet, at("A1:A2"), { kind: "bars", color: "#1c62c9" });
    const { from, to } = painted(other.sheet, 0, 0).bar!;
    expect([from, to].map((v) => Math.round(v * 100))).toEqual([0, 33]);
  });

  it("knows today and days from it", () => {
    const now = new Date(2026, 0, 10);
    expect(comparand("2026-01-10", now)).toBe(comparand("today", now));
    expect(comparand("=TODAY()+7", now)).toBe(comparand("2026-01-17", now));
    expect(comparand("Paid")).toBe("paid");
  });
});

describe("what may be typed", () => {
  const options = [{ text: "To do" }, { text: "Done", color: "#ccffcc" }];
  it("refuses what is not in a list or not between two numbers", () => {
    const { book, sheet } = made([["done"]]);
    setCheck(book, sheet, at("A1:A9"), { kind: "list", options });
    setCheck(book, sheet, at("B1:B9"), { kind: "number", least: 0, most: 100 });
    expect(refused(sheet, 1, 0, "Later")).toMatchObject({ kind: "list" });
    expect(["done", "", "=A1"].map((t) => refused(sheet, 1, 0, t))).toEqual([
      undefined,
      undefined,
      undefined,
    ]);
    expect(optionAt(sheet, 0, 0)?.color).toBe("#ccffcc");
    expect(refused(sheet, 1, 1, "101")).toBeDefined();
    expect(refused(sheet, 1, 1, "50%")).toBeUndefined();
    setCheck(book, sheet, at("B1:B9"), { kind: "number", least: 0, most: 100, free: true });
    expect(refused(sheet, 1, 1, "101")).toBeUndefined();
  });
  it("takes a part of an area back and leaves the rest", () => {
    const { book, sheet } = made();
    setCheck(book, sheet, at("A1:C9"), { kind: "tick" });
    setCheck(book, sheet, at("B2"), null);
    expect(sheet.checkAt(1, 1)).toBeUndefined();
    expect([sheet.checkAt(0, 1), sheet.checkAt(1, 0), sheet.checkAt(8, 2)]).toEqual([
      { kind: "tick" },
      { kind: "tick" },
      { kind: "tick" },
    ]);
    expect(without(at("A1:C9"), at("E1"))).toEqual([at("A1:C9")]);
  });
});

it("both come back from an excel file", () => {
  const { book, sheet } = made(list);
  const rules: RuleSpec[] = [
    when("more", "300"),
    when("between", "1", "5"),
    when("is", 'say "hi"'),
    when("less", "today+7"),
    when("has", "a & b"),
    when("same"),
    when("bottom", "3"),
    when("below"),
    { kind: "when", when: "empty", style: { color: "#cc0000", bold: true, strike: true } },
    { kind: "scale", colors: ["#ff0000", "#ffff00", "#00ff00"] },
    { kind: "bars", color: "#1c62c9" },
  ];
  // the last one that is added comes first
  for (const r of rules.toReversed()) addRule(book, sheet, at("B1:B4"), r);
  setCheck(book, sheet, at("A1:A9"), {
    kind: "list",
    options: [{ text: "Rent" }, { text: "Food" }],
  });
  setCheck(book, sheet, at("C1:C9"), { kind: "tick" });
  setCheck(book, sheet, at("D1:D9"), { kind: "number", least: 1, whole: true, free: true });
  setCheck(book, sheet, at("E1"), { kind: "date", least: 46000, most: 46100 });
  const again = new Book();
  expect(readXlsx(writeXlsx(book), again).lost).toEqual([]);
  const [s] = again.sheets;
  expect(s!.rules.map((r) => r.rule)).toEqual(
    rules.map((r) => (r.kind === "when" && r.to === "today+7" ? { ...r, to: "today()+7" } : r)),
  );
  expect(s!.rules[0]).toMatchObject(at("B1:B4"));
  const checks = s!.checks.map((k) => [k.c0, k.check]);
  expect(checks.toSorted((a, b) => Number(a[0]) - Number(b[0]))).toEqual(
    sheet.checks.map((k) => [k.c0, k.check]).toSorted((a, b) => Number(a[0]) - Number(b[0])),
  );
});
