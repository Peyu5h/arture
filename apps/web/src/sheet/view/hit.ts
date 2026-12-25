import type { Cell } from "@arture/sheet";
import { filterButton } from "./filter";
import type { GridView } from "./grid";
import { HEAD } from "./layout";
import { HANDLE } from "./marks";

export type Hit =
  | { on: "all" }
  | { on: "cols" | "rows"; i: number; edge: number | null }
  | { on: "handle" }
  | { on: "filter"; c: number }
  | { on: "cell"; cell: Cell };
const NEAR = 4;

// what is under a point of the window
export function hit(view: GridView, x: number, y: number): Hit {
  const { s } = view;
  const at = view.layout;
  const { sheet } = s;
  if (x < at.side && y < HEAD) return { on: "all" };
  if (x < at.side || y < HEAD) {
    const across = y < HEAD;
    const { r, c } = at.cell(x, y);
    const i = across ? c : r;
    const px = across ? x : y;
    const track = across ? sheet.colTrack : sheet.rowTrack;
    const start = across ? at.x(i) : at.y(i);
    const end = start + track.sizeOf(i) * at.k;
    const edge = end - px <= NEAR ? i : px - start <= NEAR && i > 0 ? i - 1 : null;
    return { on: across ? "cols" : "rows", i, edge };
  }
  if (!s.editing.open && !s.chart && s.sel.areas.length === 1) {
    const b = at.box(s.area);
    const near = (v: number, to: number) => Math.abs(v - to) <= HANDLE / 2 + 2;
    if (near(x, b.x + b.w - 1) && near(y, b.y + b.h - 1)) return { on: "handle" };
  }
  const cell = at.cell(x, y);
  if (sheet.filter && cell.r === sheet.filter.r0) {
    const b = filterButton(at, cell.c);
    if (b && x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h)
      return { on: "filter", c: cell.c };
  }
  return { on: "cell", cell };
}
