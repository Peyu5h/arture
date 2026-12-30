import {
  addChart,
  Book,
  type ChartType,
  changeChart,
  chartData,
  rectOf,
  type as write,
} from "@arture/sheet";
import { expect, test } from "vitest";
import * as Y from "yjs";
import { lookOf, picture } from "@/sheet/chart/draw";

const wide = (t: string, px: number) => t.length * px * 0.56;
function make(type: ChartType, rows: string[][]) {
  const book = new Book(new Y.Doc());
  const sheet = book.sheet(book.addSheet())!;
  write(
    book,
    sheet,
    rows.flatMap((row, r) => row.map((text, c) => ({ r, c, text }))),
  );
  const range = rectOf({ r: 0, c: 0 }, { r: rows.length - 1, c: rows[0]!.length - 1 });
  const id = addChart(book, sheet, { type, range, x: 300, y: 40, title: "Sales" });
  const draw = () => {
    const spec = sheet.charts.find((c) => c.id === id)!;
    return picture(chartData(sheet, spec), spec, lookOf(spec, false, "Geist"), wide)!;
  };
  return { book, sheet, id, draw };
}
type Box = { x: number; y: number; w: number; h: number };
const inside = (b: Box, w: number, h: number) =>
  b.x >= -1 && b.y >= -1 && b.x + b.w <= w + 1 && b.y + b.h <= h + 1;
const many = [
  ["Day", "North", "South"],
  ...Array.from({ length: 30 }, (_, i) => [`Day ${i + 1}`, String(10 + i), String(60 - 3 * i)]),
];

test("every kind stays in its box, whatever the numbers", () => {
  for (const type of ["columns", "bars", "line", "area", "donut", "scatter"] as const) {
    const pic = make(type, many).draw();
    expect(pic.layers.length).toBeGreaterThan(5);
    for (const l of pic.layers) expect(inside(l.props as Box, pic.w, pic.h), l.name).toBe(true);
  }
});

test("bars are as long as their numbers and stand on zero", () => {
  const { draw } = make("columns", many);
  const { marks } = draw();
  const north = marks.filter((m) => m.label.endsWith("North"));
  const south = marks.filter((m) => m.label.endsWith("South"));
  const k = north[29]!.box.h / 39;
  expect(north[0]!.box.h).toBeCloseTo(10 * k, 4);
  expect(south[29]!.box.h).toBeCloseTo(27 * k, 4);
  expect(south[29]!.box.y).toBeCloseTo(north[0]!.box.y + north[0]!.box.h, 4);
});

test("a few numbers are written at their bars in the format of the cells", () => {
  const { draw, book, sheet, id } = make("columns", [
    ["Month", "Sales"],
    ["May", "$12.50"],
    ["June", "$8.00"],
  ]);
  const said = () => draw().layers.flatMap((l) => (l.name.startsWith("Value ") ? [l.text] : []));
  expect(said()).toEqual(["$12.50", "$8.00"]);
  changeChart(book, sheet, id, { type: "donut" });
  expect(said()).toEqual(["$12.50", "$8.00"]);
  expect(draw().layers[0]).toMatchObject({ name: "Title", text: "Sales" });
});

test("a missing number breaks a line and draws no bar", () => {
  const rows = [["Day", "A"], ...["1", "2", "", "4", "5"].map((v, i) => [`d${i}`, v])];
  const line = make("line", rows).draw();
  const path = line.layers.find((l) => l.name === "Line A")!;
  expect((path.props.d as string).match(/M/g)).toHaveLength(2);
  expect(make("columns", rows).draw().marks).toHaveLength(4);
});

test("a long column keeps its peaks and all of its length", () => {
  const rows = Array.from({ length: 5000 }, (_, i) => [
    `d${i}`,
    String(i === 3333 ? 900 : i === 4000 ? -50 : i % 7),
  ]);
  const { draw } = make("line", [["Day", "A"], ...rows]);
  const { marks } = draw();
  expect(marks.length).toBeLessThan(450);
  expect(marks.find((m) => m.label === "d3333")?.value).toBe("900");
  expect(marks.find((m) => m.label === "d4000")?.value).toBe("-50");
  expect(marks.at(-1)?.label).toBe("d4999");
});
