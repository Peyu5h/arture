import type { Cell, Rect, Sheet } from "@arture/sheet";

export const HEAD = 24;
// one of up to four parts of the view: frozen rows and columns never scroll
export type Pane = Rect & { x: number; y: number; w: number; h: number; dx: number; dy: number };
export type Box = { x: number; y: number; w: number; h: number };

// where everything stands in the window onto a sheet, in css px from its top left
export class Layout {
  readonly side: number;
  // the frozen part
  readonly fx: number;
  readonly fy: number;
  readonly panes: Pane[];
  constructor(
    readonly sheet: Sheet,
    readonly k: number,
    readonly w: number,
    readonly h: number,
    readonly sx: number,
    readonly sy: number,
  ) {
    const { rowTrack: rows, colTrack: cols, frozen } = sheet;
    this.fx = Math.min(cols.start(frozen.c) * k, w * 0.7);
    this.fy = Math.min(rows.start(frozen.r) * k, h * 0.7);
    const last = rows.find((sy + h) / k) + 1;
    this.side = Math.max(44, String(last).length * 7.5 + 18);
    const across = this.parts(
      frozen.c,
      this.side,
      this.fx,
      sx,
      w,
      (px) => cols.find(px),
      cols.axis.count,
    );
    const down = this.parts(frozen.r, HEAD, this.fy, sy, h, (px) => rows.find(px), rows.axis.count);
    this.panes = down.flatMap((d) =>
      across.map((a) => ({
        r0: d.from,
        r1: d.to,
        c0: a.from,
        c1: a.to,
        x: a.at,
        y: d.at,
        w: a.size,
        h: d.size,
        dx: a.shift,
        dy: d.shift,
      })),
    );
  }

  private parts(
    frozen: number,
    head: number,
    fixed: number,
    scroll: number,
    size: number,
    find: (px: number) => number,
    count: number,
  ) {
    const from = head + fixed;
    const main = {
      from: Math.max(frozen, find((scroll + fixed) / this.k)),
      to: Math.min(count - 1, find((scroll + size - head) / this.k)),
      at: from,
      size: Math.max(0, size - from),
      // what turns px of the sheet into px of the window
      shift: head - scroll,
    };
    return frozen
      ? [main, { from: 0, to: frozen - 1, at: head, size: fixed, shift: head }]
      : [main];
  }

  // where a column or a row begins in the window
  x(c: number) {
    const px = this.sheet.colTrack.start(c) * this.k + this.side;
    return c < this.sheet.frozen.c ? px : px - this.sx;
  }
  y(r: number) {
    const px = this.sheet.rowTrack.start(r) * this.k + HEAD;
    return r < this.sheet.frozen.r ? px : px - this.sy;
  }
  box(b: Rect): Box {
    const [x, y] = [this.x(b.c0), this.y(b.r0)];
    const { rowTrack, colTrack, frozen } = this.sheet;
    // the far edge goes with its own last cell, which may be on the other side of a frozen line
    const right = (colTrack.start(b.c1) + colTrack.sizeOf(b.c1)) * this.k + this.side;
    const bottom = (rowTrack.start(b.r1) + rowTrack.sizeOf(b.r1)) * this.k + HEAD;
    return {
      x,
      y,
      w: Math.max(b.c1 < frozen.c ? right : right - this.sx, x) - x,
      h: Math.max(b.r1 < frozen.r ? bottom : bottom - this.sy, y) - y,
    };
  }
  // the cell under a point; past the edges the nearest one
  cell(x: number, y: number): Cell {
    const { rowTrack, colTrack } = this.sheet;
    const px = x - this.side;
    const py = y - HEAD;
    return {
      c: Math.max(0, colTrack.find((px < this.fx ? Math.max(0, px) : px + this.sx) / this.k)),
      r: Math.max(0, rowTrack.find((py < this.fy ? Math.max(0, py) : py + this.sy) / this.k)),
    };
  }
}
