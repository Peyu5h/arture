import { Engine } from "@arture/engine";
import { expect, test } from "vitest";
import { type Chart, chart, written } from "../src/chart";
import { drawChart } from "../src/chart/draw";
import { ticks } from "../src/chart/scale";
import type { ChartData } from "../src/deck";
import { houseLook } from "../src/deck-house";

const style = { ink: "#111111", color: "#aaaaaa", accent: "#dd3311", font: "Inter", size: 28 };
const wide = (t: string, px: number) => t.length * px * 0.56;
const [w, h] = [1000, 600];
const data = (form: ChartData["form"], values: number[], more: Partial<ChartData> = {}) => ({
  form,
  unit: "%",
  labels: values.map((_, i) => `L${i}`),
  series: [{ name: "a", values }],
  ...more,
});
const make = (d: ChartData, mark?: string) =>
  chart({ data: d, w, h, style: { ...style, mark }, wide });
const said = (c: Chart) => c.layers.flatMap((l) => (l.name.startsWith("Value ") ? [l.text] : []));

test("a value is written the way a person would", () => {
  expect(written(144000, "litres a day")).toBe("144,000");
  expect(written(6, "$M")).toBe("$6M");
  expect(written(-1200.5, "€")).toBe("-€1,200.5");
  expect(written(40, "%")).toBe("40%");
  expect(written(12, "km")).toBe("12 km");
  expect(written(0, "$M")).toBe("0");
});

test("columns and bars are exactly as long as their numbers, and say them", () => {
  const values = [12.5, 50, 0, 100, -25];
  for (const [form, long] of [
    ["columns", "h"],
    ["bars", "w"],
  ] as const) {
    const c = make(data(form, values));
    const k = c.marks[3]!.box[long] / 100;
    for (const [i, m] of c.marks.entries())
      expect(m.box[long]).toBeCloseTo(Math.abs(values[i]!) * k, 6);
    expect(said(c)).toEqual(["12.5%", "50%", "0", "100%", "-25%"]);
    // everything stays in the box it was given
    for (const { props } of c.layers) {
      const b = props as { x: number; y: number; w: number; h: number };
      expect(b.x).toBeGreaterThan(-20);
      expect(b.y).toBeGreaterThan(-1);
      expect(b.x + b.w).toBeLessThan(w + 20);
      expect(b.y + b.h).toBeLessThan(h + 1);
    }
  }
});

test("points of a line stand at their values on a scale of round numbers", () => {
  const values = [2.1, 2.6, 1.4, 11.2];
  const c = make(data("line", values));
  const mid = c.marks.map(({ box }) => box.y + box.h / 2);
  const zero = c.layers.find((l) => l.name === "Scale 0")!.props.y as number;
  const five = c.layers.find((l) => l.name === "Scale 5")!.props.y as number;
  const k = (zero - five) / 5;
  for (const [i, v] of values.entries()) expect(zero - mid[i]!).toBeCloseTo(v * k, 6);
  expect(ticks(2.1, 11.2)).toEqual({ lo: 0, hi: 15, at: [0, 5, 10, 15] });
  expect(ticks(0.2, 0.31).at).toEqual([0, 0.2, 0.4]);
  // close together far above zero, a line from zero would be flat
  expect(ticks(96, 99).lo).toBe(96);
});

test("slices of a donut turn as far as their share", () => {
  const c = make(data("donut", [10, 30, 60]), "L1");
  const parts = c.layers.filter((l) => l.name.startsWith("Part "));
  const end = (d: string) => {
    // the last point of the outer edge, before the line in to the hole
    const [x, y] = d.split("L")[0]!.split(" ").slice(-2).map(Number) as [number, number];
    const turn = Math.atan2(y - 500, x - 500) / (2 * Math.PI) + 0.25;
    return (turn + 1) % 1;
  };
  const ends = parts.map((l) => end(l.props.d as string));
  expect(ends[0]).toBeCloseTo(0.1, 2);
  expect(ends[1]).toBeCloseTo(0.4, 2);
  expect(ends[2]).toBeCloseTo(0.9975, 2);
  expect(parts.map((l) => l.props.fill)).toEqual(["#aaaaaa", "#dd3311", "#aaaaaa"]);
});

test("names too long for their columns lie down as bars", () => {
  const labels = ["Community and neighbourhood events in the park", "Shop", "Stall"];
  const flat = make(
    data("columns", [3, 9, 4], { labels, series: [{ name: "a", values: [3, 9, 4] }] }),
  );
  expect(flat.marks[1]!.box.w).toBeGreaterThan(flat.marks[1]!.box.h);
});

test("the tool draws the numbers of the outline and nothing a model typed", () => {
  const engine = new Engine();
  const page = engine.addPage(1920, 1080, "#ffffff");
  const slide = {
    title: "t",
    message: "",
    kind: "chart" as const,
    layout: "wide",
    facts: [],
    chart: data("columns", [4, 8], { unit: "litres a day" }),
    picture: "",
    photo: "",
    sample: false,
    notes: "",
  };
  const brief = {
    deck: { title: "", audience: "" },
    look: houseLook(),
    slide,
    ground: "ground" as const,
  };
  const at = { x: 110, y: 400, w: 1700, h: 560, mark: "L1" };
  const r = drawChart(engine, page, { ...at, values: [99, 99] }, { brief });
  expect(r).toMatchObject({ ok: true, marks: [{ value: "4" }, { value: "8" }] });
  expect(r).toHaveProperty("note", expect.stringContaining("litres a day"));
  // a second one takes the place of the first
  drawChart(engine, page, { ...at, w: 900 }, { brief });
  const groups = engine.store.childIds(page).map((id) => engine.store.get(id)!);
  expect(groups.map((g) => [g.name, g.w])).toEqual([["Chart", 900]]);
  const none = { ...brief, slide: { ...slide, chart: data("none", []) } };
  expect(drawChart(engine, page, at, { brief: none }).ok).toBe(false);
});
