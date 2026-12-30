import { type Chart, chart, type Layer, type Wide } from "@arture/ai-client/chart";
import { type ChartSpec, chartData, type Drawn, isPercent, type Sheet, said } from "@arture/sheet";
import { type Look, plot } from "./plot";

// shapes are laid out large, the size they have on a page, and shown smaller on the sheet
export const SCALE = 2.4;
export const SIZE = 28;

// told apart by people who see fewer colours too; checked as a set on both grounds
const LIGHT = [
  "#3a6fc4",
  "#d9692f",
  "#1f9e8a",
  "#c98a00",
  "#c65b8f",
  "#4d8a3a",
  "#7a5fc7",
  "#c4483f",
];
const DARK = [
  "#4b84dc",
  "#cf6a35",
  "#2a9d88",
  "#b98a1e",
  "#c9659a",
  "#5f9a49",
  "#8d78dd",
  "#d25f55",
];
export const COLORS = LIGHT;

export function lookOf(spec: ChartSpec, dark: boolean, font: string): Look {
  const all = dark ? DARK : LIGHT;
  const own = spec.color && LIGHT.indexOf(spec.color);
  // the chosen colour comes first and the rest keep their order
  const first =
    own === undefined ? all[0]! : (own as number) >= 0 ? all[own as number]! : spec.color!;
  return {
    ink: dark ? "#f0efea" : "#1c1c1c",
    ground: dark ? "#1a1a16" : "#ffffff",
    colors: [first, ...all.filter((c) => c !== first)],
    font,
    size: SIZE,
  };
}

const PARTS = 8;
const REST = "Other";
const GREY = "#8f8e88";
// the largest parts, and everything else as one
function parts({ labels, series }: Drawn) {
  const values = series[0]!.values;
  const all = labels
    .map((label, i) => ({ label: label || String(i + 1), v: values[i] ?? 0 }))
    .filter((p) => p.v > 0)
    .sort((a, b) => b.v - a.v);
  if (all.length <= PARTS) return all;
  const rest = all.slice(PARTS - 1).reduce((sum, p) => sum + p.v, 0);
  return [...all.slice(0, PARTS - 1), { label: REST, v: rest }];
}
// how a value is written by the shapes that carry their own
function unitOf(format: string | undefined) {
  if (isPercent(format)) return "%";
  return format?.match(/[$€£¥]/)?.[0] ?? "";
}
// in the format of the cells, which knows about decimals
function restate(made: Chart, values: number[], format: string | undefined): Chart {
  const words = values.map((v) => said(Number(v.toPrecision(12)), format).text);
  let at = 0;
  return {
    layers: made.layers.map((l) =>
      l.name.startsWith("Value ") ? { ...l, text: words[at++]! } : l,
    ),
    marks: made.marks.map((m, i) => ({ ...m, value: words[i]! })),
  };
}
const tidy = (v: number, percent: boolean) => Number((percent ? v * 100 : v).toFixed(2));

export type Picture = Chart & { w: number; h: number };

export function picture(sheet: Sheet, spec: ChartSpec, look: Look, wide: Wide): Picture | null {
  const data = chartData(sheet, spec);
  if (!data) return null;
  const [w, h] = [spec.w * SCALE, spec.h * SCALE];
  const pad = SIZE * 0.9;
  const head = spec.title ? SIZE * 2 : 0;
  const inner = { w: w - pad * 2, h: h - pad * 2 - head };
  const made = body(data, spec, look, wide, inner);
  if (!made) return null;
  const move = <T extends { x?: unknown; y?: unknown }>(b: T): T => ({
    ...b,
    x: (b.x as number) + pad,
    y: (b.y as number) + pad + head,
  });
  const title: Layer[] = spec.title
    ? [
        {
          type: "text",
          name: "Title",
          text: spec.title,
          props: {
            x: pad,
            y: pad * 0.8,
            w: inner.w,
            h: SIZE * 1.5,
            font: look.font,
            size: SIZE * 1.15,
            weight: 600,
            color: look.ink,
            lineHeight: 1.2,
          },
        },
      ]
    : [];
  return {
    w,
    h,
    layers: [...title, ...made.layers.map((l) => ({ ...l, props: move(l.props) }))],
    marks: made.marks.map((m) => ({ ...m, box: move(m.box) })),
  };
}

function body(
  data: Drawn,
  spec: ChartSpec,
  look: Look,
  wide: Wide,
  { w, h }: { w: number; h: number },
): Chart | null {
  const { type } = spec;
  const { labels, series, format } = data;
  const percent = isPercent(format);
  const unit = unitOf(format);
  const style = {
    ink: look.ink,
    color: look.colors[0]!,
    accent: look.colors[0]!,
    font: look.font,
    size: look.size,
  };
  if (type === "donut") {
    const all = parts(data);
    if (!all.length) return null;
    const values = all.map((p) => tidy(p.v, percent));
    const names = all.map((p) => p.label);
    const made = chart({
      data: { form: "donut", unit, labels: names, series: [{ name: series[0]!.name, values }] },
      w,
      h,
      style,
      wide,
    });
    // a colour for each part, as for the series of other charts
    const paint = new Map(names.map((n, i) => [n, n === REST ? GREY : look.colors[i]!]));
    const layers = made.layers.map((l) => {
      const color = paint.get(l.name.replace(/^(Part|Key) /, ""));
      if (!color || l.type === "text") return l;
      const { opacity: _, ...props } = l.props;
      return { ...l, props: { ...props, fill: color } };
    });
    return restate(
      { ...made, layers },
      all.map((p) => p.v),
      format,
    );
  }
  // a few bars say their own numbers and need no scale
  const values = series[0]!.values.map((v) => tidy(v ?? 0, percent));
  const long = Math.max(
    ...values.map((v) => wide(v.toLocaleString("en-US"), look.size * 1.1, 700)),
  );
  const fits =
    type === "bars" ? h / values.length > look.size * 1.6 : w / values.length > long + 16;
  if (
    (type === "columns" || type === "bars") &&
    series.length === 1 &&
    fits &&
    !series[0]!.values.includes(null)
  )
    return restate(
      chart({
        data: { form: type, unit, labels, series: [{ name: series[0]!.name, values }] },
        w,
        h,
        style,
        wide,
      }),
      series[0]!.values.map((v) => v ?? 0),
      format,
    );
  return plot({
    form: type,
    data,
    w,
    h,
    look,
    wide,
    say: (v) => said(Number(v.toPrecision(12)), format).text,
  });
}
