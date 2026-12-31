import { expect, test } from "vitest";
import { flow, rows, toBlocks, toText } from "@/pdf/save/flow";

const word = (text: string, x: number, y: number, size = 10) => ({
  text,
  x,
  y,
  size,
  angle: 0,
  w: text.length * size * 0.5,
});
const line = (text: string, y: number, size = 10, x = 50) => word(text, x, y, size);

test("words on one line are one, and another column is not", () => {
  const all = [
    word("Rent", 50, 100),
    word("is", 73, 100),
    word("Due", 300, 100),
    word("in", 50, 112),
  ];
  expect(rows(all).map((l) => l.text)).toEqual(["Rent is", "Due", "in"]);
  expect(rows([{ ...word("Draft", 50, 50), angle: -45 }])).toEqual([]);
});

test("lines become headings, paragraphs and items again", () => {
  const page = rows([
    line("Agreement", 40, 24),
    line("The studio is on the first floor of the boat-", 80),
    line("house, at the end of the row.", 92),
    line("Rent is due on the first of the month, and it", 104),
    line("covers heat and water.", 116),
    line("• Keys are returned", 140),
    line("• Walls are left as they", 152),
    line("were", 164, 10, 58),
    line("1. Sign", 190),
  ]);
  const parts = flow([page]);
  expect(parts.map((p) => [p.kind, p.level, p.text])).toEqual([
    ["text", 1, "Agreement"],
    ["text", 0, "The studio is on the first floor of the boathouse, at the end of the row."],
    ["text", 0, "Rent is due on the first of the month, and it covers heat and water."],
    ["bullet", 0, "Keys are returned"],
    ["bullet", 0, "Walls are left as they were"],
    ["number", 0, "Sign"],
  ]);
  expect(toBlocks(parts).content?.map((b) => [b.type, b.content?.length])).toEqual([
    ["heading", 1],
    ["paragraph", 1],
    ["paragraph", 1],
    ["bulletList", 2],
    ["orderedList", 1],
  ]);
  expect(toText(parts)).toContain("\n\n- Keys are returned\n- Walls are left");
});
