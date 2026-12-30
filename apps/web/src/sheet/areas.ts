import { type Cell, type Rect, rectOf, type Sheet, span } from "@arture/sheet";

export type Selection = {
  // the cell that is typed into, and the corner across from it in the last area
  at: Cell;
  head: Cell;
  areas: Rect[];
};
export const HOME: Selection = {
  at: { r: 0, c: 0 },
  head: { r: 0, c: 0 },
  areas: [rectOf({ r: 0, c: 0 })],
};

// areas grow to take in whole merged cells
export function wholeOf(sheet: Sheet, b: Rect): Rect {
  let all = b;
  for (let again = true; again; ) {
    again = false;
    for (const m of sheet.merges) {
      const next = span(all, m);
      if (m.r0 > all.r1 || m.r1 < all.r0 || m.c0 > all.c1 || m.c1 < all.c0) continue;
      if (next.r0 < all.r0 || next.c0 < all.c0 || next.r1 > all.r1 || next.c1 > all.c1) {
        all = next;
        again = true;
      }
    }
  }
  return all;
}

// a single cell stands for everything written around it
export function blockOf(sheet: Sheet, b: Rect): Rect {
  const m = sheet.mergeAt(b.r0, b.c0);
  if (b.r0 !== b.r1 || b.c0 !== b.c1) if (!m || m.r1 !== b.r1 || m.c1 !== b.c1) return b;
  const { rows, cols } = sheet.used;
  const all = { ...b };
  const row = (r: number) => {
    if (r < 0 || r >= rows) return false;
    for (let c = Math.max(0, all.c0 - 1); c <= Math.min(cols - 1, all.c1 + 1); c++)
      if (sheet.content(r, c) !== undefined) return true;
    return false;
  };
  const col = (c: number) => {
    if (c < 0 || c >= cols) return false;
    for (let r = Math.max(0, all.r0 - 1); r <= Math.min(rows - 1, all.r1 + 1); r++)
      if (sheet.content(r, c) !== undefined) return true;
    return false;
  };
  for (let more = true; more; ) {
    more = false;
    while (row(all.r0 - 1)) [all.r0, more] = [all.r0 - 1, true];
    while (row(all.r1 + 1)) [all.r1, more] = [all.r1 + 1, true];
    while (col(all.c0 - 1)) [all.c0, more] = [all.c0 - 1, true];
    while (col(all.c1 + 1)) [all.c1, more] = [all.c1 + 1, true];
  }
  return all;
}
