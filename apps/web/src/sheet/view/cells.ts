import {
  inside,
  isError,
  meet,
  type Rect,
  type Result,
  type Sheet,
  type Style,
  said,
} from "@arture/sheet";
import type { Layout, Pane } from "./layout";
import { fontOf, SIZE, widthOf, wrapped } from "./text";
import { inkFor, inkOn, type Paint } from "./theme";

const PAD = 6;
export const LINE = 1.35;
// how far words may come in from cells outside the view
const REACH = 12;

export type Shown = {
  // cells found by the search, and the one looked at
  hits: Set<string> | null;
  // left empty, as somebody is typing over it
  open: { r: number; c: number } | null;
  dpr: number;
};
type Item = { r: number; c: number; b: Rect | null; v: Result; style: Style };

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
    const style = sheet.style(r, c);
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
    if (shown.hits?.has(`${r},${c}`)) fill(ctx, p.hit, x, y, w - line, h - line);
    if (style.top || style.right || style.bottom || style.left) edged.push({ style, x, y, w, h });
    if (shown.open && shown.open.r === r && shown.open.c === c) return;
    const v = sheet.value(r, c);
    if (v === undefined || v === null || v === "") return;
    const own = table && r === table.r0 && !style.bold ? { ...style, bold: true as const } : style;
    items.push({ r, c, b, v, style: own });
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

const snap = (v: number, dpr: number) => Math.round(v * dpr) / dpr;
function fill(
  ctx: CanvasRenderingContext2D,
  color: string,
  x: number,
  y: number,
  w: number,
  h: number,
) {
  ctx.fillStyle = color;
  ctx.fillRect(x, y, w, h);
}

const WIDE = { thin: 1, dotted: 1, medium: 2, thick: 3, double: 3 };
function borders(
  ctx: CanvasRenderingContext2D,
  { style, x, y, w, h }: { style: Style; x: number; y: number; w: number; h: number },
  p: Paint,
) {
  const sides = [
    [style.top, x, y, x + w, y],
    [style.right, x + w, y, x + w, y + h],
    [style.bottom, x, y + h, x + w, y + h],
    [style.left, x, y, x, y + h],
  ] as const;
  for (const [edge, x0, y0, x1, y1] of sides) {
    if (!edge) continue;
    const t = WIDE[edge.w];
    const color = edge.c ? inkFor(edge.c, p.dark) : p.fg;
    const [px, py] = [Math.round(x0) - Math.ceil(t / 2), Math.round(y0) - Math.ceil(t / 2)];
    const [long, tall] = [Math.round(x1) - Math.round(x0), Math.round(y1) - Math.round(y0)];
    const flat = tall === 0;
    if (edge.w === "dotted")
      for (let i = 0; i < (flat ? long : tall); i += 3)
        fill(ctx, color, px + (flat ? i : 0), py + (flat ? 0 : i), 1, 1);
    else if (edge.w === "double")
      for (const o of [0, 2])
        fill(
          ctx,
          color,
          px + (flat ? 0 : o),
          py + (flat ? o : 0),
          flat ? long + 1 : 1,
          flat ? 1 : tall + 1,
        );
    else fill(ctx, color, px, py, flat ? long + t : t, flat ? t : tall + t);
  }
}

export const sideOf = (v: Result, s: Style) =>
  s.align ?? (typeof v === "number" ? "right" : typeof v === "string" ? "left" : "center");

function words(
  ctx: CanvasRenderingContext2D,
  sheet: Sheet,
  k: number,
  pane: Pane,
  { r, c, b, v, style }: Item,
  p: Paint,
  dpr: number,
) {
  const { rowTrack, colTrack } = sheet;
  const x = colTrack.start(c) * k + pane.dx;
  const y = rowTrack.start(r) * k + pane.dy;
  const w = (colTrack.start((b?.c1 ?? c) + 1) - colTrack.start(c)) * k;
  const h = (rowTrack.start((b?.r1 ?? r) + 1) - rowTrack.start(r)) * k;
  const font = fontOf(style, p.family, k);
  const pad = PAD * k;
  const out = said(v, style.format);
  let text = out.text;
  const side = sideOf(v, style);
  const wide = widthOf(text, font);
  const size = (style.size ?? SIZE) * k;
  const height = size * LINE;
  let lines = [text];
  let [x0, x1] = [x, x + w];
  if (typeof v === "string") {
    if (style.wrap || text.includes("\n")) lines = wrapped(text, font, w - pad * 2);
    else if (wide > w - pad * 2 && !b) {
      // over empty neighbours, as far as it needs
      const free = (i: number) => sheet.value(r, i) === undefined && !sheet.mergeAt(r, i);
      const need = wide + pad * 2 - w;
      if (side !== "right")
        for (let i = c + 1; x1 - (x + w) < need && i < colTrack.axis.count && free(i); i++)
          x1 += colTrack.sizeOf(i) * k;
      if (side !== "left")
        for (let i = c - 1; x - x0 < need && i >= 0 && free(i); i--) x0 -= colTrack.sizeOf(i) * k;
      if (!style.fill) {
        // the hairlines under it would cut through the words
        const line = 1 / dpr;
        const [from, to] =
          side === "right"
            ? [Math.max(x0, x + w - wide - pad), x + w]
            : [x, Math.min(x1, x + wide + pad)];
        for (let i = c, edge = x + w; side !== "right" && edge < to; i++) {
          fill(
            ctx,
            p.bg,
            snap(edge, dpr) - line,
            snap(y, dpr),
            line,
            snap(y + h, dpr) - snap(y, dpr) - line,
          );
          edge += colTrack.sizeOf(i + 1) * k;
        }
        for (let i = c - 1, edge = x; side === "right" && edge > from; i--) {
          fill(
            ctx,
            p.bg,
            snap(edge, dpr) - line,
            snap(y, dpr),
            line,
            snap(y + h, dpr) - snap(y, dpr) - line,
          );
          edge -= colTrack.sizeOf(i) * k;
        }
      }
    }
  } else if (typeof v === "number" && wide > w - pad) {
    text = "#".repeat(Math.max(1, Math.floor((w - pad) / widthOf("#", font))));
    lines = [text];
  }
  ctx.font = font;
  ctx.fillStyle = isError(v)
    ? p.danger
    : style.color
      ? style.fill
        ? style.color
        : inkFor(style.color, p.dark)
      : style.fill
        ? inkOn(style.fill)
        : out.color
          ? inkFor(NAMED[out.color] ?? "#c62828", p.dark)
          : p.fg;
  const all = lines.length * height;
  const clip = wide > x1 - x0 - pad || lines.length > 1 || all > h;
  if (clip) {
    ctx.save();
    ctx.beginPath();
    ctx.rect(x0, y, x1 - x0 - 1, h - 1);
    ctx.clip();
  }
  const room = h - all;
  const gap = Math.min(3 * k, Math.max(0, room / 2));
  // more lines than fit begin at the top
  const top =
    room < 0 || style.valign === "top"
      ? y + gap
      : style.valign === "middle"
        ? y + room / 2
        : y + room - gap;
  ctx.textBaseline = "alphabetic";
  lines.forEach((l, i) => {
    const lw = widthOf(l, font);
    const tx = side === "right" ? x + w - pad - lw : side === "center" ? x + (w - lw) / 2 : x + pad;
    const ty = top + (i + 0.5) * height + size * 0.355;
    if (ty < y - height || ty > y + h + height) return;
    ctx.fillText(l, tx, ty);
    const thin = Math.max(1, size / 14);
    if (style.underline) ctx.fillRect(tx, ty + size * 0.14, lw, thin);
    if (style.strike) ctx.fillRect(tx, ty - size * 0.28, lw, thin);
  });
  if (clip) ctx.restore();
}

const NAMED: Record<string, string> = {
  red: "#c62828",
  blue: "#1c62c9",
  green: "#157a48",
  black: "#1a1a1a",
  white: "#ffffff",
  yellow: "#e3c25a",
  cyan: "#0b7285",
  magenta: "#b8286b",
};
