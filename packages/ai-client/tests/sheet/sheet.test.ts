import { applyBatch, Book, type Rect } from "@arture/sheet";
import { expect, it } from "vitest";
import { z } from "zod";
import { outline, readPart, resultsOf } from "../../src/sheet";
import { SHEET_SYSTEM, sheetTools, withSheet } from "../../src/sheet/tools";

const HERE: Rect = { r0: 1, c0: 1, r1: 2, c1: 1 };
function budget(rows = 3) {
  const book = new Book();
  const label = "Fill";
  const items = Array.from({ length: rows }, (_, i) => [`Item ${i + 1}`, `$${i + 1}`]);
  const done = applyBatch(book, {
    label,
    sheet: "Budget",
    make: true,
    writes: [{ at: "A1", rows: [["Item", "Cost"], ...items, ["Total", `=SUM(B2:B${rows + 1})`]] }],
    charts: [{ type: "donut", at: `A1:B${rows + 1}`, title: "Shares" }],
    freeze: 1,
  });
  if (!done.ok) throw new Error(done.error);
  applyBatch(book, { label, sheet: "Notes", make: true, writes: [{ at: "B2", rows: [["a|b"]] }] });
  return { book, sheet: book.sheet(done.sheet)!, here: { sheet: done.sheet, chosen: HERE } };
}

it("tells the open sheet whole, with formulas and what they come to, and the top of the others", () => {
  const { book, sheet, here } = budget();
  expect(outline(book, here)).toContain("=SUM(B2:B4) is not worked out yet");
  sheet.results.set(sheet.key(4, 1), 6);
  expect(outline(book, here)).toBe(`sheet "Budget" (open), A1:B5, first 1 rows stay in view
chosen: B2:B3
   A | B
1: Item | Cost
2: Item 1 | $1
3: Item 2 | $2
4: Item 3 | $3
5: Total | =SUM(B2:B4) is $6
chart: donut of A1:B4 "Shares"
sheet "Notes", A1:B2
   A | B
2:  | a¦b`);
});

it("cuts a long sheet short, and reads the rest when asked", () => {
  const { book, here } = budget(500);
  const told = outline(book, here);
  expect(told).toContain("40: Item 39 | $39\nnot shown: 462 more rows; read_sheet shows them");
  const part = readPart(book, "budget", "A300:B301");
  expect(part.ok && part.sheet).toContain("300: Item 299 | $299\n301: Item 300 | $300");
  expect(readPart(book, "None", undefined).ok).toBe(false);
  expect(readPart(book, undefined, "nowhere").ok).toBe(false);
});

it("says what the formulas came to, and which cells show an error anywhere", () => {
  const { book, sheet } = budget();
  const written: Rect[] = [{ r0: 4, c0: 0, r1: 4, c1: 1 }];
  sheet.results.set(sheet.key(4, 1), 6);
  expect(resultsOf(book, sheet.id, written)).toEqual({ results: "B5 $6" });
  sheet.results.set(sheet.key(4, 1), { error: "#DIV/0!" });
  expect(resultsOf(book, sheet.id, written)).toMatchObject({ errors: "Budget!B5 #DIV/0!" });
  expect(resultsOf(book, sheet.id, [])).toHaveProperty("next");
});

// paid on every step
it("keeps its prompt and tools short, and the prompt in front", () => {
  const schemas = Object.entries(sheetTools).map(([name, t]) => ({
    name,
    description: t.description,
    input: z.toJSONSchema(t.inputSchema as z.ZodType, { io: "input" }),
  }));
  expect(SHEET_SYSTEM.length + JSON.stringify(schemas).length).toBeLessThan(9000);
  expect(withSheet("x").startsWith(SHEET_SYSTEM)).toBe(true);
});
