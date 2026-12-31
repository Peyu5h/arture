import * as Y from "yjs";
import type { Rect } from "../a1";
import { type Book, newId } from "../book";
import type { Sheet } from "../sheet";
import { ChartSpec, type ChartType } from "../specs";

export function rename(book: Book, sheet: Sheet, name: string): string | null {
  const next = name.trim();
  if (!next || next === sheet.name) return null;
  if (/[[\]*?/\\:]/.test(next)) return "A name cannot have any of [ ] * ? / \\ :";
  if (next.length > 31) return "A name can have 31 characters at most.";
  const taken = book.idOf(next);
  if (taken && taken !== sheet.id) return "Another sheet has this name.";
  book.edit(() => sheet.y.set("name", next));
  return null;
}

export function removeSheet(book: Book, sheet: Sheet) {
  if (book.sheets.filter((s) => !s.hidden).length > 1) book.edit(() => book.root.delete(sheet.id));
}

// to its place among the sheets, from zero
export function moveSheet(book: Book, sheet: Sheet, to: number) {
  const others = book.sheets.filter((s) => s !== sheet);
  const [a, b] = [others[to - 1], others[to]];
  const order = a && b ? (a.order + b.order) / 2 : a ? a.order + 1 : (b?.order ?? 1) - 1;
  book.edit(() => sheet.y.set("order", order));
}

export function copySheet(book: Book, sheet: Sheet): string {
  return book.edit(() => {
    const id = book.addSheet(sheet.name, sheet);
    const y = book.root.get(id)!;
    for (const [k, v] of sheet.y.entries())
      if (v instanceof Y.AbstractType) y.set(k, v.clone());
      else if (k !== "name" && k !== "order") y.set(k, v);
    return id;
  });
}

// begins with the time and a count, so that ids sort in the order they were made
let count = 0;
const laterId = () =>
  `${Date.now().toString(36)}${String(count++ % 1000).padStart(3, "0")}${newId()}`;

export type NewChart = { type: ChartType; range: Rect; title?: string; x: number; y: number };
// a chart whose corner stands at some px of the sheet
export function addChart(book: Book, sheet: Sheet, o: NewChart & { w?: number; h?: number }) {
  const id = laterId();
  const { range, x, y, w = 480, h = 300, type, title = "" } = o;
  const spec = { type, title, w, h, range: sheet.keep(range), ...headsOf(sheet, range) };
  book.edit(() => sheet.part("charts").set(id, { ...spec, ...placed(sheet, x, y) }));
  return id;
}
// `as` joins edits in a row, like the letters of a title
export function changeChart(
  book: Book,
  sheet: Sheet,
  id: string,
  patch: Partial<ChartSpec>,
  as?: string,
) {
  const map = sheet.part<ChartSpec>("charts");
  const next = ChartSpec.safeParse({
    ...map.get(id),
    // another block of cells has other columns
    ...(patch.range && { skip: undefined }),
    ...patch,
  });
  if (next.success) book.edit(() => map.set(id, next.data), as && `${id} ${as}`);
}
export const dropChart = (book: Book, sheet: Sheet, id: string) =>
  book.edit(() => sheet.part("charts").delete(id));

// where a point of the sheet is, held by the cell under it
export function placed(sheet: Sheet, x: number, y: number) {
  const [px, py] = [Math.max(0, x), Math.max(0, y)];
  const { rowTrack, colTrack } = sheet;
  const [r, c] = [rowTrack.find(py), colTrack.find(px)];
  return {
    row: sheet.rows.id(r),
    col: sheet.cols.id(c),
    dx: Math.round(px - colTrack.start(c)),
    dy: Math.round(py - rowTrack.start(r)),
  };
}

// words over numbers are names of series; words or dates beside them are names of points
export function headsOf(sheet: Sheet, b: Rect) {
  const number = (r: number, c: number) => typeof sheet.value(r, c) === "number";
  const some = sheet.trimmed(b) ?? b;
  const names = some.c1 > some.c0 && !number(some.r1, some.c0);
  const head = some.r1 > some.r0 && !number(some.r0, some.c1);
  return { head, names };
}
