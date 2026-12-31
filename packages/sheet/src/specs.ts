import { z } from "zod";

export const Hex = z.string().regex(/^#[0-9a-f]{6}$/i);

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

// when a rule paints a cell
export const WHENS = {
  more: "is more than",
  less: "is less than",
  between: "is between",
  is: "is",
  isnt: "is not",
  has: "contains",
  hasnt: "does not contain",
  empty: "is empty",
  full: "is not empty",
  same: "appears more than once",
  top: "is one of the highest",
  bottom: "is one of the lowest",
  above: "is above the average",
  below: "is below the average",
} as const;
export type When = keyof typeof WHENS;
export const Marks = z.object({
  fill: Hex.optional(),
  color: Hex.optional(),
  bold: z.literal(true).optional(),
  italic: z.literal(true).optional(),
  strike: z.literal(true).optional(),
});
export type Marks = z.infer<typeof Marks>;
export const RuleSpec = z.discriminatedUnion("kind", [
  z.object({
    kind: z.literal("when"),
    when: z.enum(Object.keys(WHENS) as [When, ...When[]]),
    // as somebody types it; how many for the highest and the lowest
    to: z.string().max(200).optional(),
    and: z.string().max(200).optional(),
    style: Marks,
  }),
  // from the lowest number to the highest
  z.object({ kind: z.literal("scale"), colors: z.array(Hex).min(2).max(3) }),
  z.object({ kind: z.literal("bars"), color: Hex }),
]);
export type RuleSpec = z.infer<typeof RuleSpec>;
// where it paints, by lasting names, and its place among the others: the first one wins
export type Rule = { range: string; order: number; rule: RuleSpec };

// grounds that dark words stay readable on
export const PALE = ["#fbe3df", "#fbe9cf", "#dfeedd", "#d8ecee", "#dde7f8", "#eee2ee", "#ededed"];
export const colored = (texts: readonly string[]) =>
  texts.map((text, i) => ({ text, color: PALE[(i + 2) % PALE.length]! }));
// what may stand in a cell
export const CheckSpec = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("tick") }),
  z.object({
    kind: z.literal("list"),
    options: z
      .array(z.object({ text: z.string().min(1).max(200), color: Hex.optional() }))
      .max(200),
    // anything else may be typed too, and is only marked
    free: z.boolean().optional(),
  }),
  z.object({
    kind: z.literal("number"),
    least: z.number().optional(),
    most: z.number().optional(),
    whole: z.boolean().optional(),
    free: z.boolean().optional(),
  }),
  z.object({
    kind: z.literal("date"),
    // days as they are counted
    least: z.number().optional(),
    most: z.number().optional(),
    free: z.boolean().optional(),
  }),
]);
export type CheckSpec = z.infer<typeof CheckSpec>;
export type Check = { range: string; check: CheckSpec };
