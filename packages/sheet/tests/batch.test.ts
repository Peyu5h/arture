import { expect, it } from "vitest";
import { applyBatch, isError } from "../src";
import { made, shown } from "./make";

const label = "Change it";

it("makes a sheet with a table, a chart and names that stay in view, as one step", () => {
  const { book } = made([["a"]]);
  const steps = book.history.undoStack.length;
  const costs = (food: string) =>
    applyBatch(book, {
      label,
      sheet: "Costs",
      make: true,
      writes: [
        {
          at: "A1",
          rows: [
            ["Item", "Cost"],
            ["Rent", "$900"],
            ["Food", food],
          ],
        },
      ],
      styles: [{ at: "A1:B1", style: { bold: true } }],
      sort: { at: "A2:B3", by: "B" },
      charts: [{ type: "columns", at: "A1:B3", title: "Costs" }],
      freeze: 1,
    });
  // what a formula comes to is not known yet
  expect(costs("=B2/3")).toMatchObject({ error: expect.stringContaining("batch of its own") });
  expect(book.sheets).toHaveLength(1);
  const done = costs("$300");
  if (!done.ok) throw new Error(done.error);
  const sheet = book.sheet(done.sheet)!;
  expect(sheet).toMatchObject({ name: "Costs", frozen: { r: 1, c: 0 } });
  expect(sheet.charts).toMatchObject([
    { type: "columns", title: "Costs", head: true, names: true },
  ]);
  // to the right of what it draws
  expect(sheet.cols.index(sheet.charts[0]!.col)).toBe(2);
  expect(shown(sheet, "A2:A3").flat()).toEqual(["Food", "Rent"]);
  expect(sheet.text(1, 1)).toBe("$300");
  expect(book.history.undoStack.length).toBe(steps + 1);
  book.history.undo();
  expect(book.sheets).toHaveLength(1);
});

it("puts rows in and takes them out before it writes", () => {
  const { book, sheet } = made([["Item"], ["Rent"], ["Old"], ["Food"], ["=COUNTA(A2:A4)"]]);
  const done = applyBatch(book, {
    label,
    insert: ["2:3"],
    remove: ["5:5"],
    writes: [{ at: "A2", rows: [["Water"], ["Gas"]] }],
  });
  expect(done).toMatchObject({ ok: true });
  expect(shown(sheet, "A1:A6").flat()).toEqual([
    "Item",
    "Water",
    "Gas",
    "Rent",
    "Food",
    "=COUNTA(A4:A5)",
  ]);
  book.history.undo();
  expect(shown(sheet, "A1:A4").flat()).toEqual(["Item", "Rent", "Old", "Food"]);
});

it("sorts by a column, and says why when it cannot", () => {
  const { book, sheet } = made([
    ["Item", "Cost"],
    ["Rent", "900"],
    ["Food", "300"],
    ["Gas", "=B2/2"],
  ]);
  const by = (at: string, down = false) => applyBatch(book, { label, sort: { at, by: "B", down } });
  expect(by("A2:B4")).toMatchObject({ error: expect.stringContaining("worked out") });
  sheet.results.set(sheet.key(3, 1), 450);
  expect(by("A2:B4", true)).toMatchObject({ ok: true });
  expect(shown(sheet, "A2:A4").flat()).toEqual(["Rent", "Gas", "Food"]);
});

it.each([
  [{ insert: ["B2:C3"] }, "B2:C3"],
  [{ remove: ["B"] }, "B"],
  [{ sheet: "Plan", make: true }, "a name of its own"],
  [{ make: true }, "a name of its own"],
  [{ charts: [{ type: "pie", at: "A1:B2" }] }, "charts[0].type"],
])("changes nothing for %o", (part, said) => {
  const { book } = made([["a"]]);
  const done = applyBatch(book, { label, writes: [{ at: "A1", rows: [["b"]] }], ...part });
  expect(done).toMatchObject({ ok: false, error: expect.stringContaining(said) });
  expect(book.sheets[0]!.value(0, 0)).toBe("a");
});

it("joins an edit that goes by the same name, whatever is edited inside", () => {
  const { book, sheet } = made([["a"]]);
  const steps = book.history.undoStack.length;
  const write = (text: string) =>
    applyBatch(book, { label, writes: [{ at: "A1", rows: [[text]] }] }, "request");
  write("b");
  write("c");
  expect(book.history.undoStack.length).toBe(steps + 1);
  book.history.undo();
  expect(sheet.value(0, 0)).toBe("a");
  expect(isError(sheet.value(0, 0))).toBe(false);
});

it("sets rules, choices, a filter and sizes, and takes all of it back at once", () => {
  const { book, sheet } = made([
    ["Item", "State", "Due"],
    ["Print", "Open", "2027-01-08"],
    ["Post", "Done", "2027-02-08"],
  ]);
  const done = applyBatch(book, {
    label,
    rules: [
      { at: "C2:C3", when: "less", to: "today" },
      { at: "C2:C3", when: "scale" },
    ],
    checks: [
      { at: "B2:B3", take: "list", options: ["Open", "Done"] },
      { at: "C2:C3", take: "date", least: "2027-01-01" },
    ],
    table: { at: "A1:C3", tone: "blue" },
    filter: { at: "A1:C3", by: "B", test: "has", to: "Open" },
    sizes: [{ at: "A:A", px: 200 }],
    merge: ["E1:F1"],
    rename: "Orders",
  });
  expect(done).toMatchObject({ ok: true, written: 0 });
  expect(sheet.rules.map((r) => r.rule.kind)).toEqual(["when", "scale"]);
  expect(sheet.checkAt(2, 1)).toMatchObject({ options: [{ text: "Open" }, { text: "Done" }] });
  expect(sheet.checkAt(2, 2)).toMatchObject({ least: 46388 });
  expect(sheet.rowTrack.sizeOf(2)).toBe(0);
  expect(sheet.colTrack.sizeOf(0)).toBe(200);
  expect(sheet.name).toBe("Orders");
  book.history.undo();
  expect([sheet.rules, sheet.checks, sheet.tables, sheet.merges]).toEqual([[], [], [], []]);
  expect(sheet.filter).toBeNull();
  expect(sheet.name).toBe("Plan");
});

it("says what it could not read before anything changes, and goes to a summary", () => {
  const { book } = made([
    ["Item", "Cost"],
    ["Tea", "3"],
  ]);
  const wrong = applyBatch(book, {
    label,
    writes: [{ at: "A9", rows: [["x"]] }],
    checks: [{ at: "A2", take: "number", least: "soon" }],
  });
  expect(wrong).toEqual({ ok: false, error: "not a limit: soon" });
  expect(book.history.undoStack).toHaveLength(0);
  const summary = { at: "A1:B2", rows: "A", value: "B", how: "sum" };
  const done = applyBatch(book, { label, summary });
  expect(done.ok && book.nameOf(done.sheet)).toBe("Item summary");
  const none = { ...summary, at: "A1:B1" };
  expect(applyBatch(book, { label, summary: none })).toHaveProperty("problem");
});
