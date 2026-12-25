import type { Rect } from "../a1";
import type { Book } from "../book";
import { DAYS, MONTHS } from "../dates";
import { shifted } from "../formula";
import { isDate } from "../number";
import { type Content, isFormula, type Sheet } from "../sheet";
import { colsOf, put } from "./cells";

const LISTS = [DAYS, DAYS.map((d) => d.slice(0, 3)), MONTHS, MONTHS.map((m) => m.slice(0, 3))];

// what comes at a place before or after the ones given: 1 2 -> 3, Mon -> Tue, Item 1 -> Item 2
function follow(line: (Content | undefined)[], date: boolean): (i: number) => Content | null {
  const n = line.length;
  const again = (i: number) => line[((i % n) + n) % n] ?? null;
  if (line.every((v) => typeof v === "number") && (n > 1 || date)) {
    const v = line as number[];
    const step = n > 1 ? (v[n - 1]! - v[0]!) / (n - 1) : 1;
    const even = v.every((x, i) => Math.abs(x - v[0]! - i * step) < 1e-9 * (1 + Math.abs(x)));
    // the best straight line through uneven ones
    const mean = v.reduce((a, b) => a + b, 0) / n;
    const mid = (n - 1) / 2;
    const slope = even
      ? step
      : v.reduce((a, x, i) => a + (i - mid) * (x - mean), 0) /
        v.reduce((a, _, i) => a + (i - mid) ** 2, 0);
    return (i) => Number((even ? v[0]! + i * step : mean + (i - mid) * slope).toPrecision(14));
  }
  if (line.every((v) => typeof v === "string")) {
    const s = line as string[];
    for (const list of LISTS) {
      const at = s.map((x) => list.findIndex((l) => l.toLowerCase() === x.toLowerCase()));
      const step = n > 1 ? at[1]! - at[0]! : 1;
      if (
        at.every(
          (x, i) =>
            x >= 0 && x === (((at[0]! + i * step) % list.length) + list.length) % list.length,
        )
      )
        return (i) => list[(((at[0]! + i * step) % list.length) + list.length) % list.length]!;
    }
    const m = s.map((x) => /^(.*?)(\d{1,15})$/.exec(x));
    if (m.every((x) => x && x[1] === m[0]![1])) {
      const num = m.map((x) => Number(x![2]));
      const step = n > 1 ? num[1]! - num[0]! : 1;
      const wide = m[0]![2]!.startsWith("0") ? m[0]![2]!.length : 0;
      if (num.every((x, i) => x === num[0]! + i * step))
        return (i) => m[0]![1] + String(Math.abs(num[0]! + i * step)).padStart(wide, "0");
    }
  }
  return again;
}

// carries an area on over a larger one that holds it, along one direction
export function fill(book: Book, sheet: Sheet, from: Rect, to: Rect, copy = false) {
  const down = to.r0 !== from.r0 || to.r1 !== from.r1;
  const size = down ? from.r1 - from.r0 + 1 : from.c1 - from.c0 + 1;
  const lines = Array.from(
    { length: down ? from.c1 - from.c0 + 1 : from.r1 - from.r0 + 1 },
    (_, k) => {
      const at = (i: number) =>
        down ? ([from.r0 + i, from.c0 + k] as const) : ([from.r0 + k, from.c0 + i] as const);
      const all = Array.from({ length: size }, (_, i) => sheet.content(...at(i)));
      const date = isDate(sheet.style(...at(0)).format);
      const next = follow(all, date);
      return { all, next: copy ? (i: number) => all[((i % size) + size) % size] ?? null : next };
    },
  );
  const looks = lines.map((_, k) =>
    Array.from({ length: size }, (_, i) =>
      down
        ? sheet.looks.get(sheet.rows.id(from.r0 + i), sheet.cols.id(from.c0 + k))
        : sheet.looks.get(sheet.rows.id(from.r0 + k), sheet.cols.id(from.c0 + i)),
    ),
  );
  // steps from the first of the old ones, and which line
  const place = (r: number, c: number): [number, number] =>
    down ? [to.r0 + r - from.r0, c] : [to.c0 + c - from.c0, r];
  book.edit(() => {
    put(sheet, to, (r, c) => {
      const [i, k] = place(r, c);
      if (i >= 0 && i < size) return undefined;
      const old = lines[k]!.all[((i % size) + size) % size];
      if (!isFormula(old)) return lines[k]!.next(i);
      const by = i - (((i % size) + size) % size);
      return { f: shifted(old.f, sheet.id, down ? [by, 0] : [0, by], book) };
    });
    sheet.looks.fill(sheet.rows.spans(to.r0, to.r1 - to.r0 + 1), colsOf(sheet, to), (r, c) => {
      const [i, k] = place(r, c);
      return i >= 0 && i < size ? undefined : (looks[k]![((i % size) + size) % size] ?? null);
    });
  });
}
