import { expect, it } from "vitest";
import { summarize } from "../src";
import { at, made, shown } from "./make";

const SALES = [
  ["Day", "Shop", "Kind", "Sold"],
  ["2027-01-04", "North", "Tea", "$10"],
  ["2027-01-20", "South", "tea", "$20"],
  ["2027-02-02", "North", "Cake", "$5"],
  ["2027-02-09", "north", "Tea", "$7"],
];
const from = () => {
  const { book, sheet } = made(SALES);
  sheet.forget();
  return { book, sheet };
};

it("adds up by one column, with formulas on a new sheet and one step back", () => {
  const { book, sheet } = from();
  const steps = book.history.undoStack.length;
  const done = summarize(book, sheet, at("A1:D5"), { rows: 1, value: 3, how: "sum" });
  if (!done.ok) throw new Error(done.error);
  const to = book.sheet(done.sheet)!;
  expect(to.name).toBe("Shop summary");
  expect(shown(to, "A1:B4")).toEqual([
    ["Shop", "Sum of Sold"],
    ["North", "=SUMIFS(Plan!$D$2:$D$5,Plan!$B$2:$B$5,$A2)"],
    ["South", "=SUMIFS(Plan!$D$2:$D$5,Plan!$B$2:$B$5,$A3)"],
    ["Total", "=SUM(Plan!$D$2:$D$5)"],
  ]);
  expect(to.style(1, 1).format).toContain("$");
  expect(book.history.undoStack.length).toBe(steps + 1);
  // another one gets a name of its own
  const more = summarize(book, sheet, at("A1:D5"), { rows: 1, how: "count" });
  expect(more.ok && book.nameOf(more.sheet)).toBe("Shop summary 2");
});

it("sets months against another column", () => {
  const { book, sheet } = from();
  const spec = { rows: 0, cols: 2, value: 3, how: "average", per: "month" } as const;
  const done = summarize(book, sheet, at("A1:D5"), spec);
  if (!done.ok) throw new Error(done.error);
  const to = book.sheet(done.sheet)!;
  expect(to.text(2, 0)).toBe("Jan 2027");
  expect(to.text(3, 0)).toBe("Feb 2027");
  expect(shown(to, "A1:D2")).toEqual([
    ["Average of Sold", "", "", ""],
    ["Day", "Cake", "Tea", "Total"],
  ]);
  expect(to.input(2, 1)).toBe(
    '=IFERROR(AVERAGEIFS(Plan!$D$2:$D$5,Plan!$A$2:$A$5,">="&$A3,Plan!$A$2:$A$5,"<"&EDATE($A3,1),Plan!$C$2:$C$5,B$2),"")',
  );
  expect(to.input(4, 3)).toBe("=AVERAGE(Plan!$D$2:$D$5)");
});

it("says why when it cannot", () => {
  const { book, sheet } = from();
  expect(summarize(book, sheet, at("A1:D5"), { rows: 1, how: "sum" }).ok).toBe(false);
  expect(summarize(book, sheet, at("A1:D1"), { rows: 1, how: "count" }).ok).toBe(false);
  expect(book.sheets).toHaveLength(1);
});

it("takes whole columns, and a name no sheet can have", () => {
  const { book, sheet } = made([
    ["***", "Sold"],
    ["a", "1"],
    ["b", "2"],
  ]);
  sheet.forget();
  const done = summarize(book, sheet, at("A:B"), { rows: 0, value: 1, how: "sum" });
  if (!done.ok) throw new Error(done.error);
  const to = book.sheet(done.sheet)!;
  expect(to.name).toBe("summary");
  expect(shown(to, "B2:B4")[0]).toEqual(["=SUMIFS(Plan!$B$2:$B$3,Plan!$A$2:$A$3,$A2)"]);
});
