import { fill, inside, move, type Rect, rectOf, resize, type Sheet, span } from "@arture/sheet";
import { refit } from "../fit";
import type { Session } from "../session";
import { follow } from "./follow";
import type { GridView } from "./grid";

// whole rows or columns between two of them
export function full(sheet: Sheet, from: number, to: number, across: boolean): Rect {
  const { rows, cols } = sheet;
  const [a, b] = [Math.min(from, to), Math.max(from, to)];
  return across
    ? { r0: 0, r1: rows.count - 1, c0: a, c1: b }
    : { r0: a, r1: b, c0: 0, c1: cols.count - 1 };
}

export function stretch(view: GridView, e: PointerEvent, across: boolean, i: number) {
  const { s } = view;
  const { sheet } = s;
  const track = across ? sheet.colTrack : sheet.rowTrack;
  const start = across ? view.layout.x(i) : view.layout.y(i);
  const least = across ? 16 : 12;
  let size = track.sizeOf(i);
  const old = size;
  const place = () => {
    view.drag = { resize: { across, at: start + size * s.zoom } };
    view.draw();
  };
  place();
  follow(
    view,
    e,
    (x, y) => {
      size = Math.max(least, ((across ? x : y) - start) / s.zoom);
      place();
    },
    (ok) => {
      view.drag = {};
      if (!ok || Math.abs(size - old) < 1) return;
      // every chosen one when it is one of them
      const b = s.sel.areas.find((a) =>
        across
          ? a.r0 === 0 && a.r1 >= sheet.rows.count - 1 && i >= a.c0 && i <= a.c1
          : a.c0 === 0 && a.c1 >= sheet.cols.count - 1 && i >= a.r0 && i <= a.r1,
      );
      const [from, to] = b ? (across ? [b.c0, b.c1] : [b.r0, b.r1]) : [i, i];
      const all = Array.from(
        { length: Math.min(5000, to - from + 1) },
        (_, k) => [from + k, size] as const,
      );
      s.book.edit(() => {
        resize(s.book, sheet, across ? "cols" : "rows", all);
        if (across)
          refit(
            s,
            all.map(([c]) => c),
          );
      });
    },
  );
}

export function carry(view: GridView, e: PointerEvent, across: boolean, b: Rect, grabbed: number) {
  const { s } = view;
  const { sheet } = s;
  const [from, to] = across ? [b.c0, b.c1] : [b.r0, b.r1];
  let drop: number | null = null;
  let moved = false;
  follow(
    view,
    e,
    (x, y) => {
      const c = view.layout.cell(x, y);
      const i = across ? c.c : c.r;
      const start = across ? view.layout.x(i) : view.layout.y(i);
      const size = (across ? sheet.colTrack : sheet.rowTrack).sizeOf(i) * s.zoom;
      const after = (across ? x : y) > start + size / 2;
      moved ||= i !== grabbed;
      drop = moved ? i + (after ? 1 : 0) : null;
      view.drag = drop === null ? {} : { drop: { across, at: start + (after ? size : 0) } };
      view.draw();
    },
    (ok) => {
      view.drag = {};
      if (!moved) {
        const cell = across ? { r: 0, c: grabbed } : { r: grabbed, c: 0 };
        return s.select([full(sheet, grabbed, grabbed, across)], cell);
      }
      if (!ok || drop === null || (drop >= from && drop <= to + 1)) return;
      const n = to - from + 1;
      move(s.book, sheet, across ? "cols" : "rows", from, n, drop);
      const at = drop > to ? drop - n : drop;
      s.select([full(sheet, at, at + n - 1, across)], across ? { r: 0, c: at } : { r: at, c: 0 });
    },
  );
}

export function pull(view: GridView, e: PointerEvent) {
  const { s } = view;
  const from = s.area;
  const copy = e.altKey || e.metaKey || e.ctrlKey;
  let to: Rect = from;
  follow(
    view,
    e,
    (x, y) => {
      const c = view.layout.cell(x, y);
      const all = span(from, rectOf(c));
      const down = Math.max(from.r0 - all.r0, all.r1 - from.r1);
      const beside = Math.max(from.c0 - all.c0, all.c1 - from.c1);
      // one direction only, the one it was pulled furthest in
      to = inside(from, c.r, c.c)
        ? from
        : down * 3 >= beside
          ? { ...all, c0: from.c0, c1: from.c1 }
          : { ...all, r0: from.r0, r1: from.r1 };
      view.drag = { fill: to };
      view.draw();
    },
    (ok) => {
      view.drag = {};
      if (!ok || to === from) return;
      fill(s.book, s.sheet, from, to, copy);
      s.select([to], s.sel.at);
    },
  );
}
// down along what is written beside it
export function fillDown(s: Session) {
  const b = s.area;
  const { sheet } = s;
  const side = b.c0 > 0 && sheet.content(b.r0, b.c0 - 1) !== undefined ? b.c0 - 1 : b.c1 + 1;
  let r = b.r1;
  while (sheet.content(r + 1, side) !== undefined) r++;
  if (r === b.r1) return;
  fill(s.book, sheet, b, { ...b, r1: r });
  s.select([{ ...b, r1: r }], s.sel.at);
}
