import { z } from "zod";
import { CHART_TYPES, Hex, Marks, TESTS, TONES, WHENS, type When } from "../specs";
import { Style } from "../style";
import { TALLIES, type Tally } from "./summary";

type TestName = keyof typeof TESTS;
// many changes in one go, as the agent asks for them
const At = z.string().max(80).describe("a cell or an area: B2, B2:D9, C:C, 3:3");
const Lines = z.string().max(20).describe("whole rows or columns: 3:5 or B:C");
const Written = z.union([z.string().max(8000), z.number(), z.boolean(), z.null()]);
const Col = z.string().max(3).describe("a column, C");
const HOWS = [...Object.keys(WHENS), "scale", "bars"] as [When, ...When[], "scale", "bars"];
const Rule = z.object({
  at: At,
  when: z.enum(HOWS),
  to: z.string().max(200).optional().describe("a number, a date, today, words, or how many"),
  and: z.string().max(200).optional().describe("the end of between"),
  style: Marks.optional(),
  colors: z.array(Hex).min(1).max(3).optional().describe("of a scale from low to high, or of bars"),
});
const Limit = z.union([z.number(), z.string().max(40)]).optional();
const Check = z.object({
  at: At,
  take: z.enum(["anything", "tick", "list", "number", "date"]),
  options: z.array(z.string().min(1).max(200)).max(200).optional(),
  least: Limit,
  most: Limit,
  whole: z.boolean().optional(),
});
export const Batch = z.object({
  label: z.string().max(80).describe("what the change does, 2 to 6 words"),
  sheet: z.string().max(31).optional().describe("its name; the open one when left out"),
  make: z.boolean().default(false).describe("true makes a new sheet of that name"),
  // in the order they are done
  insert: z
    .array(Lines)
    .max(50)
    .default([])
    .describe("empty ones put in, which then stand at this place"),
  remove: z.array(Lines).max(50).default([]).describe("as numbered after insert, last ones first"),
  clear: z.array(At).max(100).default([]),
  writes: z
    .array(
      z.object({
        at: At.describe("the top left cell the rows are written from"),
        rows: z
          .array(z.array(Written).max(200))
          .min(1)
          .max(2000)
          .describe("rows of values as typed: 12, 5%, 2026-01-05, =SUM(A1:A9); null leaves a cell"),
      }),
    )
    .max(100)
    .default([]),
  styles: z
    .array(z.object({ at: At, style: Style }))
    .max(200)
    .default([]),
  sort: z
    .object({
      at: At.describe("without the names on top"),
      by: Col,
      down: z.boolean(),
    })
    .partial({ down: true })
    .optional()
    .describe("by a column, C"),
  charts: z
    .array(
      z.object({
        type: z.enum(CHART_TYPES),
        at: At.describe("with the names on top and beside"),
        title: z.string().max(120).default(""),
      }),
    )
    .max(10)
    .default([]),
  merge: z.array(At).max(100).default([]),
  split: z.array(At).max(100).default([]).describe("merged cells taken apart"),
  rules: z.array(Rule).max(50).default([]).describe("colours that follow what is in the cells"),
  unrule: z.array(At).max(50).default([]).describe("where such rules go"),
  checks: z.array(Check).max(50).default([]).describe("what may stand in the cells"),
  notes: z
    .array(
      z.object({
        at: z.string().max(10).describe("one cell"),
        text: z.string().max(4000).optional(),
        link: z.string().max(2000).optional(),
      }),
    )
    .max(200)
    .default([])
    .describe("words about a cell, or the page it opens; empty ones go"),
  table: z
    .object({ at: At, tone: z.enum(TONES).nullable() })
    .optional()
    .describe("striped rows under strong names; null takes the look away"),
  filter: z
    .object({
      at: At,
      by: Col.optional(),
      test: z.enum(Object.keys(TESTS) as [TestName, ...TestName[]]).optional(),
      to: z.string().max(200),
    })
    .partial({ to: true })
    .nullish()
    .describe("arrows on the names of at, and only rows that pass; null shows all again"),
  sizes: z
    .array(z.object({ at: Lines, px: z.number().min(16).max(1000) }))
    .max(100)
    .default([]),
  hide: z.array(Lines).max(50).default([]),
  show: z.array(Lines).max(50).default([]).describe("hidden ones"),
  freeze: z.number().int().min(0).max(20).optional().describe("rows that stay in view"),
  summary: z
    .object({
      at: At.describe("with the names on top"),
      rows: Col,
      cols: Col.optional(),
      value: Col.optional().describe("the numbers; not for count"),
      how: z.enum(Object.keys(TALLIES) as [Tally, ...Tally[]]),
      per: z.enum(["month", "year"]).optional().describe("puts dates together"),
    })
    .optional()
    .describe("a pivot table on a new sheet, one row for each value of column rows"),
  rename: z.string().max(31).optional(),
});
export type Batch = z.output<typeof Batch>;
export type BatchInput = z.input<typeof Batch>;
