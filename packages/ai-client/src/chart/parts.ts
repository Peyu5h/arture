import type { ChartData } from "../deck";

export type Box = { x: number; y: number; w: number; h: number };
export type ChartStyle = {
  ink: string;
  // the marks, and the one that matters
  color: string;
  accent: string;
  font: string;
  // px of a label
  size: number;
  // the label of the part in the accent colour
  mark?: string | undefined;
};
// width of words in px at a size
export type Wide = (text: string, size: number, weight: number) => number;
export type Layer = { type: string; name: string; text?: string; props: Record<string, unknown> };
// layers of a chart from the top left of its box, and where the shape of each value came out
export type Chart = { layers: Layer[]; marks: { label: string; value: string; box: Box }[] };

const CURRENCY = /^[$€£¥₹]/;
// a value the way a person writes it: $6M, 40%, 144,000, 12 km
// a longer unit is a word, and said once beside the chart
export const SHORT_UNIT = 3;
export function written(v: number, unit: string) {
  const n = new Intl.NumberFormat("en", { maximumFractionDigits: 10 }).format(Math.abs(v));
  const sign = v < 0 ? "-" : "";
  if (v === 0) return "0";
  if (CURRENCY.test(unit)) return `${sign}${unit[0]}${n}${unit.slice(1)}`;
  if (!unit || unit.length > SHORT_UNIT) return sign + n;
  return `${sign}${n}${/^([%‰°×xkKMB]|°[CF]|bn)$/.test(unit) ? "" : " "}${unit}`;
}

export const text = (
  name: string,
  words: string,
  b: Partial<Box>,
  s: ChartStyle,
  more: object = {},
): Layer => ({
  type: "text",
  name,
  text: words,
  props: { font: s.font, size: s.size, weight: 500, color: s.ink, lineHeight: 1.15, ...b, ...more },
});
export const fill = (color: string, opacity = 1) => ({
  fill: color,
  ...(opacity < 1 && { opacity }),
});
// several series of one colour, told apart by strength
export const SHADE = [1, 0.55, 0.28];

export type Input = { data: ChartData; w: number; h: number; style: ChartStyle; wide: Wide };

// the series a slide is about in the accent colour, the others in the quiet one
export const tone = (j: number, own: number, s: ChartStyle) =>
  j === own ? fill(s.accent) : fill(s.color, (j < own ? j : j - 1) ? 0.5 : 1);
