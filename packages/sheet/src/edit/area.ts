import { inside, meet, type Rect } from "../a1";
import type { Book } from "../book";
import { shifted } from "../formula";
import { type Content, isError, isFormula, type Result, type Sheet } from "../sheet";
import type { FilterRule, FilterSpec, TableSpec } from "../specs";
import type { StylePatch } from "../style";
import { colsOf, put } from "./cells";
import { hang } from "./notes";

export type Done = { ok: true } | { ok: false; error: string };

// across: every row of its own
export function merge(book: Book, sheet: Sheet, b: Rect, across = false) {
  book.edit(() => {
    unmerge(book, sheet, b);
    for (let r = b.r0; r <= b.r1; r += across ? 1 : b.r1 - b.r0 + 1) {
      const area = across ? { ...b, r0: r, r1: r } : b;
      if (area.r0 === area.r1 && area.c0 === area.c1) continue;
      // the first thing written in it stays, at the corner
      let first: Content | undefined;
      const some = sheet.trimmed(area);
      for (let y = area.r0; some && y <= some.r1 && first === undefined; y++)
        for (let x = area.c0; x <= some.c1 && first === undefined; x++) first = sheet.content(y, x);
      if (some) put(sheet, some, () => null);
      if (first !== undefined) sheet.cells.set(sheet.rows.id(area.r0), sheet.cols.id(b.c0), first);
      sheet.part<string>("merges").set(sheet.key(area.r0, area.c0), sheet.keep(area));
    }
  });
}
export function unmerge(book: Book, sheet: Sheet, b: Rect) {
  book.edit(() => {
    for (const m of sheet.merges) if (meet(m, b)) sheet.part("merges").delete(m.id);
  });
}

export type SortKey = { c: number; down?: boolean };
const rank = (v: Result | null | undefined) =>
  v === undefined || v === null || v === ""
    ? 4
    : typeof v === "number"
      ? 0
      : typeof v === "string"
        ? 1
        : typeof v === "boolean"
          ? 2
          : 3;
const words = new Intl.Collator("en", { numeric: true, sensitivity: "base" });
export function compare(a: Result | null | undefined, b: Result | null | undefined, down = false) {
  const [x, y] = [rank(a), rank(b)];
  // empty ones stay last either way
  if (x === 4 || y === 4) return x - y;
  const by =
    x !== y
      ? x - y
      : typeof a === "string"
        ? words.compare(a, b as string)
        : isError(a)
          ? 0
          : Number(a) - Number(b);
  return down ? -by : by;
}

export const unsortable = (sheet: Sheet, b: Rect) =>
  sheet.merges.some((m) => meet(m, b))
    ? "Merged cells cannot be sorted. Unmerge them first."
    : undefined;

// whole rows of the area change places, with their looks; what a formula reads beside it
// goes along as copying would
export function sort(book: Book, sheet: Sheet, area: Rect, keys: SortKey[]): Done {
  const b = sheet.trimmed(area);
  if (!b) return { ok: true };
  const error = unsortable(sheet, b);
  if (error) return { ok: false, error };
  const rows = Array.from({ length: b.r1 - b.r0 + 1 }, (_, i) => b.r0 + i);
  const values = keys.map(({ c }) => rows.map((r) => sheet.value(r, c)));
  const order = rows.map((_, i) => i);
  order.sort((x, y) => {
    for (const [k, { down }] of keys.entries()) {
      const by = compare(values[k]![x], values[k]![y], down);
      if (by) return by;
    }
    return x - y;
  });
  if (order.every((o, i) => o === i)) return { ok: true };
  const width = b.c1 - b.c0 + 1;
  const old = rows.map((r) =>
    Array.from({ length: width }, (_, c) => [
      sheet.content(r, b.c0 + c),
      sheet.looks.get(sheet.rows.id(r), sheet.cols.id(b.c0 + c)),
    ]),
  );
  const notes = sheet.notes.filter((n) => inside(b, n.r, n.c));
  book.edit(() => {
    for (const n of notes) hang(sheet, n, null);
    for (const { r, c, ...note } of notes)
      hang(sheet, { r: b.r0 + order.indexOf(r - b.r0), c }, note);
    put(sheet, b, (r, c) => {
      const v = old[order[r]!]![c]![0] as Content | undefined;
      return isFormula(v) ? { f: shifted(v.f, sheet.id, [r - order[r]!, 0], book) } : (v ?? null);
    });
    if (old.some((row) => row.some((x) => x[1])))
      sheet.looks.fill(
        sheet.rows.spans(b.r0, rows.length),
        colsOf(sheet, b),
        (r, c) => (old[order[r]!]![c]![1] as StylePatch | undefined) ?? null,
      );
  });
  return { ok: true };
}

export function setTable(book: Book, sheet: Sheet, b: Rect, tone: TableSpec["tone"] | null) {
  book.edit(() => {
    const map = sheet.part<TableSpec>("tables");
    for (const t of sheet.tables) if (meet(t, b)) map.delete(t.id);
    if (tone) map.set(sheet.key(b.r0, b.c0), { range: sheet.keep(b), tone });
  });
}

export function setFilter(book: Book, sheet: Sheet, b: Rect | null) {
  book.edit(() => {
    if (b) sheet.y.set("filter", { range: sheet.keep(b), by: {} } satisfies FilterSpec);
    else sheet.y.delete("filter");
  });
}
export function filterBy(book: Book, sheet: Sheet, c: number, rule: FilterRule | null) {
  const f = sheet.y.get("filter") as FilterSpec | undefined;
  if (!f) return;
  const { [sheet.cols.id(c)]: _, ...by } = f.by;
  const next = rule ? { ...by, [sheet.cols.id(c)]: rule } : by;
  book.edit(() => sheet.y.set("filter", { range: f.range, by: next }));
}
