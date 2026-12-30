import { keptRect } from "./formula";
import { isError, type Sheet } from "./sheet";
import type { ChartSpec } from "./specs";

export type Drawn = {
  labels: string[];
  series: { name: string; values: (number | null)[] }[];
  // the columns they came from
  cols: number[];
  // for scatter: where each point stands across
  xs: number[] | null;
  // the format its numbers are written in
  format?: string;
};

const MOST_POINTS = 400;
const MOST_SERIES = 8;

// of many rows the ones where something is highest or lowest, stretch by stretch, so that the
// line keeps its shape and no peak is lost
function thinned(rows: number[], read: ((r: number) => number | null)[], most: number) {
  if (rows.length <= most) return rows;
  const size = Math.ceil((rows.length * read.length * 2) / most);
  const kept = new Set([rows[0]!, rows.at(-1)!]);
  for (let at = 0; at < rows.length; at += size)
    for (const value of read) {
      let [low, high] = [-1, -1];
      let [least, top] = [Number.POSITIVE_INFINITY, Number.NEGATIVE_INFINITY];
      for (let i = at; i < Math.min(rows.length, at + size); i++) {
        const v = value(rows[i]!);
        if (v === null) continue;
        if (v < least) [low, least] = [rows[i]!, v];
        if (v > top) [high, top] = [rows[i]!, v];
      }
      if (low >= 0) kept.add(low).add(high);
    }
  return [...kept].sort((a, b) => a - b);
}

// the numbers of a chart as they are now: a series for every column that has any
export function chartData(sheet: Sheet, spec: ChartSpec, most = MOST_POINTS): Drawn | null {
  const kept = keptRect(spec.range, sheet.rows, sheet.cols);
  const b = kept && sheet.trimmed(kept);
  if (!b) return null;
  const top = b.r0 + (spec.head ? 1 : 0);
  const all: number[] = [];
  for (let r = top; r <= b.r1; r++) if (sheet.rowTrack.sizeOf(r) > 0) all.push(r);
  const number = (r: number, c: number) => {
    const v = sheet.value(r, c);
    return typeof v === "number" ? v : null;
  };
  const measured =
    spec.type === "scatter" &&
    b.c1 > b.c0 &&
    all.every((r) => number(r, b.c0) !== null || sheet.value(r, b.c0) === undefined);
  const named = !measured && spec.names && b.c1 > b.c0;
  const cols: number[] = [];
  for (let c = b.c0 + (measured || named ? 1 : 0); c <= b.c1 && cols.length < MOST_SERIES; c++) {
    if (!sheet.colTrack.sizeOf(c) || spec.skip?.includes(sheet.cols.id(c))) continue;
    if (all.some((r) => number(r, c) !== null)) cols.push(c);
  }
  if (!cols.length) return null;
  // the parts of a whole are all counted
  const rows =
    spec.type === "donut"
      ? all
      : thinned(
          all,
          cols.map((c) => (r) => number(r, c)),
          most,
        );
  const format = cols.map((c) => sheet.style(top, c).format).find(Boolean);
  return {
    labels: rows.map((r) => (named ? sheet.text(r, b.c0) : String(r - top + 1))),
    series: cols.map((c, i) => {
      const head = spec.head ? sheet.value(b.r0, c) : null;
      const name = isError(head) ? "" : sheet.text(b.r0, c);
      return {
        name: (spec.head && name) || `Series ${i + 1}`,
        values: rows.map((r) => number(r, c)),
      };
    }),
    cols,
    xs: measured ? rows.map((r) => number(r, b.c0) ?? 0) : null,
    ...(format && { format }),
  };
}
