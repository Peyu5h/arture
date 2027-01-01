import { addressOf, inside, LINKED, meet, painted, type Rect, type Style } from "@arture/sheet";
import { borders, fill, snap } from "./borders";
import type { Layout, Pane } from "./layout";
import { bar, checked } from "./marked";
import type { Paint } from "./theme";
import { type Item, words } from "./words";

// how far words may come in from cells outside the view
const REACH = 12;

export type Shown = {
  // cells found by the search, and the one looked at
  hits: Set<string> | null;
  // left empty, as somebody is typing over it
  open: { r: number; c: number } | null;
  dpr: number;
};

// the mark of a cell with a note
function corner(ctx: CanvasRenderingContext2D, color: string, x: number, y: number, size: number) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(x - size, y);
  ctx.lineTo(x, y);
  ctx.lineTo(x, y + size);
  ctx.fill();
}

// the cells of one part of the view: grounds, hairlines, borders and words, in that order
export function paintCells(
  ctx: CanvasRenderingContext2D,
  at: Layout,
  pane: Pane,
  p: Paint,
  shown: Shown,
) {
  const { sheet, k } = at;
  const { rowTrack, colTrack } = sheet;
  const rows: { r: number; y: number; h: number }[] = [];
  for (let r = pane.r0; r <= pane.r1; r++) {
    const h = rowTrack.sizeOf(r) * k;
    if (h) rows.push({ r, y: rowTrack.start(r) * k + pane.dy, h });
  }
  const cols: { c: number; x: number; w: number }[] = [];
  for (let c = pane.c0; c <= pane.c1; c++) {
    const w = colTrack.sizeOf(c) * k;
    if (w) cols.push({ c, x: colTrack.start(c) * k + pane.dx, w });
  }
  const merges = sheet.merges.filter((m) => meet(m, pane));
  const rules = sheet.rules.filter((r) => meet(r, pane));
  const checks = sheet.checks.filter((k) => meet(k, pane));
  const noted = new Set<string>();
  for (const n of sheet.notes) if (n.text && inside(pane, n.r, n.c)) noted.add(`${n.r},${n.c}`);
  const tables = sheet.tables.filter((t) => meet(t, pane));
  const items: Item[] = [];
  const edged: { style: Style; x: number; y: number; w: number; h: number }[] = [];
  const line = 1 / shown.dpr;

  // hairlines first, so that grounds and long words can lie over them
  ctx.fillStyle = p.line;
  for (const { y, h } of rows) ctx.fillRect(pane.x, snap(y + h, shown.dpr) - line, pane.w, line);
  for (const { x, w } of cols) ctx.fillRect(snap(x + w, shown.dpr) - line, pane.y, line, pane.h);

  const cell = (
    r: number,
    c: number,
    x: number,
    y: number,
    w: number,
    h: number,
    b: Rect | null,
  ) => {
    const mark = rules.length ? painted(sheet, r, c, rules) : null;
    const own = sheet.style(r, c);
    const style: Style = mark?.style ? { ...own, ...mark.style } : own;
    const check = checks.find((x) => inside(x, r, c))?.check;
    const table = tables.find((t) => inside(t, r, c));
    let ground = style.fill;
    if (table && !ground) {
      const look = p.table[table.tone];
      ground = r === table.r0 ? look.head : (r - table.r0) % 2 ? undefined : look.band;
      if (r === table.r0) fill(ctx, look.line, x, y + h - 2 * line, w, 2 * line);
    }
    if (ground || b) {
      const [x0, y0] = [snap(x, shown.dpr), snap(y, shown.dpr)];
      const [x1, y1] = [snap(x + w, shown.dpr), snap(y + h, shown.dpr)];
      if (b || style.fill)
        fill(ctx, p.bg, x0 - (b ? 0 : line), y0 - (b ? 0 : line), x1 - x0 - line, y1 - y0 - line);
      if (ground)
        fill(
          ctx,
          ground,
          x0 - line,
          y0 - line,
          x1 - x0,
          y1 - y0 - (table && r === table.r0 ? line : 0),
        );
    }
    const box = { x, y, w, h };
    if (mark?.bar) bar(ctx, mark.bar, box, p);
    if (shown.hits?.has(`${r},${c}`)) fill(ctx, p.hit, x, y, w - line, h - line);
    if (style.top || style.right || style.bottom || style.left) edged.push({ style, x, y, w, h });
    if (noted.size && noted.has(`${r},${c}`)) corner(ctx, p.select, x + w - line, y, 7 * k);
    if (shown.open && shown.open.r === r && shown.open.c === c) return;
    let words: Style | null = style;
    if (check) words = checked(ctx, check, { sheet, r, c }, box, style, { p, k, dpr: shown.dpr });
    else if (table && r === table.r0 && !style.bold) words = { ...style, bold: true };
    const v = sheet.value(r, c);
    if (!words || v === undefined || v === null || v === "") return;
    if (typeof v === "string" && !words.color && addressOf(v)) words = { ...words, ...LINKED };
    items.push({ r, c, b, v, style: words });
  };
  for (const { r, y, h } of rows)
    for (const { c, x, w } of cols)
      if (!merges.some((m) => inside(m, r, c))) cell(r, c, x, y, w, h, null);
  for (const m of merges) {
    const [x, y] = [colTrack.start(m.c0) * k + pane.dx, rowTrack.start(m.r0) * k + pane.dy];
    const w = (colTrack.start(m.c1 + 1) - colTrack.start(m.c0)) * k;
    const h = (rowTrack.start(m.r1 + 1) - rowTrack.start(m.r0)) * k;
    cell(m.r0, m.c0, x, y, w, h, m);
  }
  // words that begin left of the view and reach into it
  const first = cols[0];
  if (first && pane.c0 > sheet.frozen.c)
    for (const { r } of rows)
      for (let c = first.c; c > Math.max(sheet.frozen.c, first.c - REACH); c--) {
        if (sheet.value(r, c) !== undefined) break;
        const v = sheet.value(r, c - 1);
        if (typeof v === "string" && !sheet.mergeAt(r, c - 1))
          items.push({ r, c: c - 1, b: null, v, style: sheet.style(r, c - 1) });
        if (v !== undefined) break;
      }
  for (const e of edged) borders(ctx, e, p);
  for (const i of items) words(ctx, sheet, k, pane, i, p, shown.dpr);
}
