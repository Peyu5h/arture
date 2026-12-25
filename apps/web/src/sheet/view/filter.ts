import type { Sheet } from "@arture/sheet";
import type { Box, Layout, Pane } from "./layout";
import type { Paint } from "./theme";

const SIZE = 16;
// the button at the end of each name in the row a filter begins with
export function filterButton(at: Layout, c: number): Box | null {
  const { filter } = at.sheet;
  if (!filter || c < filter.c0 || c > filter.c1) return null;
  const b = at.box({ r0: filter.r0, r1: filter.r0, c0: c, c1: c });
  if (b.w < SIZE + 8 || !b.h) return null;
  return { x: b.x + b.w - SIZE - 4, y: b.y + (b.h - SIZE) / 2, w: SIZE, h: SIZE };
}
export const ruled = (sheet: Sheet, c: number) => !!sheet.filter?.by[sheet.cols.id(c)];

export function paintFilter(ctx: CanvasRenderingContext2D, at: Layout, pane: Pane, p: Paint) {
  const { filter } = at.sheet;
  if (!filter || filter.r0 < pane.r0 || filter.r0 > pane.r1) return;
  for (let c = Math.max(filter.c0, pane.c0); c <= Math.min(filter.c1, pane.c1); c++) {
    const b = filterButton(at, c);
    if (!b) continue;
    const on = ruled(at.sheet, c);
    ctx.fillStyle = on ? p.fg : p.bg;
    ctx.strokeStyle = on ? p.fg : p.strong;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.roundRect(b.x + 0.5, b.y + 0.5, b.w - 1, b.h - 1, 3);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = on ? p.bg : p.muted;
    ctx.lineWidth = 1.25;
    ctx.beginPath();
    for (const [y, half] of [
      [5.5, 4],
      [8.25, 2.5],
      [11, 1],
    ] as const) {
      ctx.moveTo(b.x + 8 - half, b.y + y);
      ctx.lineTo(b.x + 8 + half, b.y + y);
    }
    ctx.stroke();
  }
}
