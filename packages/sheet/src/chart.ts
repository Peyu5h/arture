import { keptRect } from "./formula";
import { isError, type Sheet } from "./sheet";
import type { ChartSpec } from "./specs";

export type Drawn = {
  labels: string[];
  series: { name: string; values: (number | null)[] }[];
  // for scatter: where each point stands across
  xs: number[] | null;
  // the format its numbers are written in
  format?: string;
};

const MOST_POINTS = 400;
const MOST_SERIES = 8;

// the numbers of a chart as they are now: a series for every column that has any
export function chartData(sheet: Sheet, spec: ChartSpec): Drawn | null {
  const kept = keptRect(spec.range, sheet.rows, sheet.cols);
  const b = kept && sheet.trimmed(kept);
  if (!b) return null;
  const top = b.r0 + (spec.head ? 1 : 0);
  const rows: number[] = [];
  for (let r = top; r <= b.r1 && rows.length < MOST_POINTS; r++)
    if (sheet.rowTrack.sizeOf(r) > 0) rows.push(r);
  const number = (r: number, c: number) => {
    const v = sheet.value(r, c);
    return typeof v === "number" ? v : null;
  };
  let first = b.c0;
  let xs: number[] | null = null;
  let labels: string[] | null = null;
  const across = spec.type === "scatter" && b.c1 > b.c0;
  if (across && rows.every((r) => number(r, b.c0) !== null || sheet.value(r, b.c0) === undefined)) {
    xs = rows.map((r) => number(r, b.c0) ?? 0);
    first++;
  } else if (spec.names && b.c1 > b.c0) {
    labels = rows.map((r) => sheet.text(r, b.c0));
    first++;
  }
  const series: Drawn["series"] = [];
  let format: string | undefined;
  for (let c = first; c <= b.c1 && series.length < MOST_SERIES; c++) {
    if (!sheet.colTrack.sizeOf(c) || spec.skip?.includes(sheet.cols.id(c))) continue;
    const values = rows.map((r) => number(r, c));
    if (!values.some((v) => v !== null)) continue;
    const head = spec.head ? sheet.value(b.r0, c) : null;
    const name = head === null || head === undefined || isError(head) ? "" : sheet.text(b.r0, c);
    format ??= sheet.style(rows[0]!, c).format;
    series.push({ name: name || `Series ${series.length + 1}`, values });
  }
  if (!series.length || !rows.length) return null;
  return {
    labels: labels ?? rows.map((_, i) => String(i + 1)),
    series,
    xs,
    ...(format && { format }),
  };
}
