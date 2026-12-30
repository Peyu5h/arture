import type * as Y from "yjs";
import type { Rect } from "../a1";
import type { Book } from "../book";
import { keyOf } from "../grid";
import type { Sheet } from "../sheet";
import { type Edge, type EdgeSide, STYLE_KEYS, type StylePatch } from "../style";
import { colsOf } from "./cells";

export const isTall = (s: Sheet, b: Rect) => b.r0 === 0 && b.r1 >= s.rows.count - 1;
export const isWide = (s: Sheet, b: Rect) => b.c0 === 0 && b.c1 >= s.cols.count - 1;

// a look for some areas. whole rows and columns keep theirs once, and it wins over what single
// cells inside had before
export function restyle(book: Book, sheet: Sheet, areas: Rect[], patch: StylePatch) {
  book.edit(() => {
    for (const b of areas) {
      const tall = isTall(sheet, b);
      const wide = isWide(sheet, b);
      if (tall || wide) broad(sheet, b, tall, wide, patch);
      else
        sheet.looks.fill(sheet.rows.spans(b.r0, b.r1 - b.r0 + 1), colsOf(sheet, b), (r, c) =>
          own(sheet, sheet.rows.id(b.r0 + r), sheet.cols.id(b.c0 + c), patch),
        );
    }
  });
}

// what one cell keeps of its own: null hides a look its row or column has
function own(sheet: Sheet, row: string, col: string, patch: StylePatch): StylePatch | null {
  const { looks } = sheet;
  const next: StylePatch = { ...looks.get(row, col), ...patch };
  const wide = [looks.map.get(","), looks.map.get(keyOf("", col)), looks.map.get(keyOf(row, ""))];
  for (const k of STYLE_KEYS)
    if (next[k] == null) {
      const over = wide.some((w) => w && (w as StylePatch)[k] != null);
      if (over && k in next) Object.assign(next, { [k]: null });
      else delete next[k];
    }
  return Object.keys(next).length ? next : null;
}

// rows win over columns, and both over the whole sheet
function broad(sheet: Sheet, b: Rect, tall: boolean, wide: boolean, patch: StylePatch) {
  const { looks, rows, cols } = sheet;
  const map = looks.map as Y.Map<StylePatch>;
  const named = Object.keys(patch) as (keyof StylePatch)[];
  const all = tall && wide;
  const ids = tall ? colsOf(sheet, b) : [];
  const old: [row: string, col: string, v: StylePatch][] = [];
  looks.each((row, col, v) => named.some((k) => k in v) && old.push([row, col, v]));
  for (const [row, col, v] of old) {
    const r = row ? rows.index(row) : -1;
    const c = col ? cols.index(col) : -1;
    if (tall && !all && row && !col)
      for (const id of ids) looks.set(row, id, own(sheet, row, id, patch));
    if (!all && !(tall ? row && c >= b.c0 && c <= b.c1 : col && r >= b.r0 && r <= b.r1)) continue;
    const left = { ...v };
    for (const k of named) delete left[k];
    const key = keyOf(row, col);
    const rest = Object.keys(left).length ? left : null;
    if (row && col) looks.set(row, col, rest);
    else if (rest) map.set(key, rest);
    else map.delete(key);
  }
  const keys = all ? [","] : ids.map((id) => keyOf("", id));
  if (!tall) for (let r = b.r0; r <= b.r1; r++) keys.push(keyOf(rows.id(r), ""));
  for (const key of keys) map.set(key, { ...map.get(key), ...patch });
  // it may be read again before this edit is over
  sheet.forget("broad");
}

export type BorderKind = "all" | "outer" | "inner" | EdgeSide | "none";
// lines around and between the cells of an area; the cells beside it let go of theirs there
export function border(book: Book, sheet: Sheet, b: Rect, kind: BorderKind, edge: Edge | null) {
  const line = kind === "none" ? null : edge;
  const inner = kind === "all" || kind === "inner" || kind === "none";
  const outer = kind === "all" || kind === "outer" || kind === "none";
  const at = (side: EdgeSide) => outer || kind === side;
  book.edit(() => {
    // a whole column gets its lines as far down as it is used
    const a = isTall(sheet, b) || isWide(sheet, b) ? sheet.trimmed(b) : b;
    if (!a) return;
    sheet.looks.fill(sheet.rows.spans(a.r0, a.r1 - a.r0 + 1), colsOf(sheet, a), (i, j) => {
      const [r, c] = [a.r0 + i, a.c0 + j];
      const patch: StylePatch = {};
      if (r === a.r0 ? at("top") : inner) patch.top = line;
      if (r === a.r1 ? at("bottom") : inner) patch.bottom = line;
      if (c === a.c0 ? at("left") : inner) patch.left = line;
      if (c === a.c1 ? at("right") : inner) patch.right = line;
      return own(sheet, sheet.rows.id(r), sheet.cols.id(c), patch);
    });
    const beside: [boolean, Rect, EdgeSide][] = [
      [at("top") && a.r0 > 0, { ...a, r0: a.r0 - 1, r1: a.r0 - 1 }, "bottom"],
      [at("bottom"), { ...a, r0: a.r1 + 1, r1: a.r1 + 1 }, "top"],
      [at("left") && a.c0 > 0, { ...a, c0: a.c0 - 1, c1: a.c0 - 1 }, "right"],
      [at("right"), { ...a, c0: a.c1 + 1, c1: a.c1 + 1 }, "left"],
    ];
    for (const [on, next, side] of beside)
      if (on)
        for (let r = next.r0; r <= next.r1; r++)
          for (let c = next.c0; c <= next.c1; c++)
            if (sheet.style(r, c)[side])
              sheet.looks.set(
                sheet.rows.id(r),
                sheet.cols.id(c),
                own(sheet, sheet.rows.id(r), sheet.cols.id(c), { [side]: null }),
              );
  });
}
