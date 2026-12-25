import type { Result, Value } from "@arture/sheet";

// cells by position; formulas come with the name their result goes back under
export type Cells = {
  sheet: number;
  r: number[];
  c: number[];
  v: (Value | null)[];
  formulas: { r: number; c: number; text: string; key: string }[];
};
export type ToCalc =
  // everything from the start, after rows, columns or sheets have changed
  { kind: "load"; names: string[]; cells: Cells[] } | { kind: "set"; cells: Cells[] };

export type Results = {
  sheet: number;
  keys: string[];
  values: Result[];
  // cells a result reaches over, by position, and those it no longer does
  spills: { r: number; c: number; v: Result | null }[];
};
export type FromCalc = { kind: "done"; results: Results[] } | { kind: "failed"; error: string };
