import { type Rect, refName } from "../a1";
import type { Axis, AxisChange } from "../axis";
import { type Book, newId } from "../book";
import { partsOf, toKept } from "../formula";
import { isFormula, type Sheet } from "../sheet";
import type { ChartSpec, FilterSpec, TableSpec } from "../specs";
import type { StylePatch } from "../style";
import { put } from "./cells";

export type Side = "rows" | "cols";
const log = (s: Sheet, side: Side) => s.y.get(side) as unknown as { push(c: AxisChange[]): void };
const axisOf = (s: Sheet, side: Side) => (side === "rows" ? s.rows : s.cols);

// new ones before `at`; they look like the one before them
export function insert(book: Book, sheet: Sheet, side: Side, at: number, n: number) {
  book.edit(() => {
    const axis = axisOf(sheet, side);
    const like = at > 0 ? axis.id(at - 1) : null;
    const id = newId();
    const looks: [string, StylePatch][] = [];
    if (like !== null)
      sheet.looks.each((row, col, v) => {
        const [own, across] = side === "rows" ? [row, col] : [col, row];
        if (own === like && (row || col)) looks.push([across, v]);
      });
    log(sheet, side).push([{ op: "add", id, n, at: axis.id(at) }]);
    for (const [across, v] of looks)
      for (let i = 0; i < n; i++) {
        const own = `${id}.${i}`;
        if (side === "rows") sheet.looks.map.set(`${own},${across}`, v);
        else sheet.looks.map.set(`${across},${own}`, v);
      }
  });
}

export function remove(book: Book, sheet: Sheet, side: Side, from: number, n: number) {
  const { used } = sheet;
  book.edit(() => {
    const area: Rect =
      side === "rows"
        ? { r0: from, r1: from + n - 1, c0: 0, c1: used.cols - 1 }
        : { r0: 0, r1: used.rows - 1, c0: from, c1: from + n - 1 };
    const some = sheet.trimmed(area);
    if (some) put(sheet, some, () => null);
    log(sheet, side).push([{ op: "del", runs: axisOf(sheet, side).spans(from, n) }]);
  });
}

// `to` is the one they will stand before, as numbered now
export function move(book: Book, sheet: Sheet, side: Side, from: number, n: number, to: number) {
  if (to >= from && to <= from + n) return;
  book.edit(() => {
    const axis = axisOf(sheet, side);
    hold(book, sheet, side, from, n);
    log(sheet, side).push([{ op: "move", runs: axis.spans(from, n), at: axis.id(to) }]);
  });
}

// an area whose edge is about to walk away takes the next one that stays as its edge
function held(a: number, b: number, from: number, n: number): [number, number] {
  const gone = (i: number) => i >= from && i < from + n;
  if (gone(a) === gone(b)) return [a, b];
  return gone(a) ? [from + n, b] : [a, from - 1];
}
function hold(book: Book, sheet: Sheet, side: Side, from: number, n: number) {
  const rect = (kept: string): string => {
    const b = sheet.rect(kept);
    if (!b) return kept;
    const next = { ...b };
    if (side === "rows") [next.r0, next.r1] = held(b.r0, b.r1, from, n);
    else [next.c0, next.c1] = held(b.c0, b.c1, from, n);
    return sheet.keep(next);
  };
  for (const s of book.sheets)
    s.cells.each((row, col, v) => {
      if (!isFormula(v)) return;
      let changed = false;
      const text = partsOf(v.f, s.id, book).map((p) => {
        if (typeof p === "string") return p;
        if ("lost" in p) return "#REF!";
        const { a, b } = p.ref;
        if (!b || p.sheet !== sheet.id) return refName(p.ref);
        const k = side === "rows" ? "r" : "c";
        const [x, y] = [a[k], b[k]];
        if (x === undefined || y === undefined) return refName(p.ref);
        const [p0, p1] = held(x, y, from, n);
        changed ||= p0 !== x || p1 !== y;
        return refName({ ...p.ref, a: { ...a, [k]: p0 }, b: { ...b, [k]: p1 } });
      });
      if (changed) s.cells.set(row, col, { f: toKept(text.join(""), s.id, book) });
    });
  const swap = <T>(name: string, get: (v: T) => string, set: (v: T, r: string) => T) => {
    const map = sheet.part<T>(name);
    for (const [id, v] of [...map.entries()]) {
      const next = rect(get(v));
      if (next !== get(v)) map.set(id, set(v, next));
    }
  };
  swap<string>(
    "merges",
    (v) => v,
    (_, r) => r,
  );
  const ranged = <T extends { range: string }>(name: string) =>
    swap<T>(
      name,
      (v) => v.range,
      (v, range) => ({ ...v, range }),
    );
  ranged<TableSpec>("tables");
  ranged<ChartSpec>("charts");
  const f = sheet.y.get("filter") as FilterSpec | undefined;
  if (f) sheet.y.set("filter", { ...f, range: rect(f.range) });
}

const letter = (side: Side) => (side === "rows" ? "r" : "c");
// null goes back to the usual size; fitted ones may be fitted again later
export function resize(
  book: Book,
  sheet: Sheet,
  side: Side,
  sizes: Iterable<readonly [at: number, px: number | null]>,
  fitted = false,
) {
  book.edit(() => {
    const map = sheet.part<number | [number]>("sizes");
    const axis: Axis = axisOf(sheet, side);
    for (const [i, px] of sizes) {
      const key = letter(side) + axis.id(i);
      if (px !== null) map.set(key, fitted ? [Math.round(px)] : Math.round(px));
      else if (map.has(key)) map.delete(key);
    }
  });
}
// whether nobody sized it by hand
export const isFitted = (sheet: Sheet, side: Side, i: number) =>
  typeof sheet.part("sizes").get(letter(side) + axisOf(sheet, side).id(i)) !== "number";
// every row or column at once
export function resizeAll(book: Book, sheet: Sheet, side: Side, px: number) {
  book.edit(() => {
    const map = sheet.part<number | [number]>("sizes");
    for (const key of [...map.keys()]) if (key[0] === letter(side)) map.delete(key);
    map.set(letter(side), Math.round(px));
  });
}

export function hide(book: Book, sheet: Sheet, side: Side, from: number, n: number, on: boolean) {
  book.edit(() => {
    const map = sheet.part<true>("hide");
    const axis = axisOf(sheet, side);
    if (on) for (let i = from; i < from + n; i++) map.set(letter(side) + axis.id(i), true);
    else
      for (const key of [...map.keys()]) {
        const i = key[0] === letter(side) ? axis.index(key.slice(1)) : -1;
        if (i >= from && i < from + n) map.delete(key);
      }
  });
}

export function freeze(book: Book, sheet: Sheet, side: Side, n: number) {
  book.edit(() => sheet.y.set(side === "rows" ? "frozenRows" : "frozenCols", n));
}
