import { z } from "zod";

const Hex = z.string().regex(/^#[0-9a-f]{6}$/i);

export const CHART_TYPES = ["columns", "bars", "line", "area", "donut", "scatter"] as const;
export const ChartSpec = z.object({
  type: z.enum(CHART_TYPES),
  // the cells it draws, by their lasting names
  range: z.string(),
  title: z.string().max(120),
  // the first row names the series, the first column the points
  head: z.boolean(),
  names: z.boolean(),
  color: Hex.optional(),
  // columns of the range it leaves out
  skip: z.array(z.string()).optional(),
  // the cell under its corner and how far from the corner of that cell, in px
  row: z.string(),
  col: z.string(),
  dx: z.number(),
  dy: z.number(),
  w: z.number(),
  h: z.number(),
});
export type ChartSpec = z.infer<typeof ChartSpec>;
export type ChartType = ChartSpec["type"];

export const TONES = ["plain", "blue", "green", "amber", "red"] as const;
export type TableSpec = { range: string; tone: (typeof TONES)[number] };

export const TESTS = {
  more: "is more than",
  less: "is less than",
  has: "contains",
  hasnt: "does not contain",
  empty: "is empty",
  full: "is not empty",
} as const;
export type FilterRule = {
  // values that are left out, as they are shown
  not?: string[];
  test?: { how: keyof typeof TESTS; to: string };
};
// by the lasting name of a column
export type FilterSpec = { range: string; by: Record<string, FilterRule> };
