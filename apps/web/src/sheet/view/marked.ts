import { type Bar, type CheckSpec, optionAt, passes, type Sheet, type Style } from "@arture/sheet";
import { snap } from "./borders";
import type { Box, Layout } from "./layout";
import { fontOf, widthOf } from "./text";
import type { Paint } from "./theme";

type Ctx = CanvasRenderingContext2D;
type Color = { fill: string; stroke?: string };
function round(ctx: Ctx, { x, y, w, h }: Box, r: number, { fill, stroke }: Color) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.fillStyle = fill;
  ctx.fill();
  if (!stroke) return;
  ctx.strokeStyle = stroke;
  ctx.lineWidth = 1;
  ctx.stroke();
}

const GAP = 3;
// how much of the lowest to the highest a number is, behind it
export function bar(ctx: Ctx, { from, to, color }: Bar, { x, y, w, h }: Box, p: Paint) {
  const room = w - GAP * 2 - 1;
  const box = {
    x: x + GAP + from * room,
    y: y + GAP,
    w: Math.max(1, (to - from) * room),
    h: h - GAP * 2 - 1,
  };
  ctx.globalAlpha = p.dark ? 0.45 : 0.28;
  round(ctx, box, 2, { fill: color });
  ctx.globalAlpha = 1;
}

const TICK = 14;
export function tickBox({ x, y, w, h }: Box, k: number): Box {
  const size = Math.min(TICK * k, w - 4, h - 4);
  return { x: x + (w - size) / 2, y: y + (h - size) / 2, w: size, h: size };
}
export function tick(ctx: Ctx, on: boolean, cell: Box, p: Paint, k: number, dpr: number) {
  const { x, y, w: s } = tickBox(cell, k);
  const box = { x: snap(x, dpr) + 0.5, y: snap(y, dpr) + 0.5, w: s - 1, h: s - 1 };
  round(ctx, box, 3 * k, { fill: on ? p.fg : p.bg, stroke: on ? p.fg : p.muted });
  if (!on) return;
  ctx.strokeStyle = p.bg;
  ctx.lineWidth = 1.6 * k;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.beginPath();
  ctx.moveTo(x + s * 0.26, y + s * 0.53);
  ctx.lineTo(x + s * 0.43, y + s * 0.7);
  ctx.lineTo(x + s * 0.75, y + s * 0.32);
  ctx.stroke();
  ctx.lineCap = "butt";
  ctx.lineJoin = "miter";
}

const ARROW = 18;
// the end of a cell that has a list, which opens it
export function listButton(at: Layout, r: number, c: number): Box | null {
  const { sheet, k } = at;
  if (sheet.checkAt(r, c)?.kind !== "list") return null;
  const b = at.box(sheet.mergeAt(r, c) ?? { r0: r, r1: r, c0: c, c1: c });
  return b.w < ARROW * k * 2 ? null : { x: b.x + b.w - ARROW * k, y: b.y, w: ARROW * k, h: b.h };
}
function arrow(ctx: Ctx, { x, y, w, h }: Box, p: Paint, k: number) {
  const [cx, cy] = [x + w - (ARROW / 2) * k, y + h / 2];
  ctx.strokeStyle = p.muted;
  ctx.lineWidth = 1.25 * k;
  ctx.beginPath();
  ctx.moveTo(cx - 3 * k, cy - 1.5 * k);
  ctx.lineTo(cx, cy + 1.5 * k);
  ctx.lineTo(cx + 3 * k, cy - 1.5 * k);
  ctx.stroke();
}

type At = { sheet: Sheet; r: number; c: number };
// what a cell shows of its check: a box to tick, the colour of what was chosen, an arrow, a
// corner where something else stands. the look its words get from it comes back; null for none
export function checked(
  ctx: Ctx,
  check: CheckSpec,
  { sheet, r, c }: At,
  cell: Box,
  style: Style,
  { p, k, dpr }: { p: Paint; k: number; dpr: number },
): Style | null {
  const v = sheet.value(r, c);
  const empty = v === undefined || v === null || v === "";
  if (check.kind === "tick" && (empty || typeof v === "boolean")) {
    tick(ctx, v === true, cell, p, k, dpr);
    return null;
  }
  let look = style;
  if (check.kind === "list") {
    const color = optionAt(sheet, r, c)?.color;
    if (color) {
      const text = sheet.text(r, c);
      const room = cell.w - (ARROW + GAP) * k;
      const w = Math.min(room, widthOf(text, fontOf(style, p.family, k)) + 10 * k);
      const box = { x: cell.x + GAP, y: cell.y + GAP, w, h: cell.h - GAP * 2 - 1 };
      round(ctx, box, Math.min(6 * k, box.h / 2), { fill: color });
      // words that know what they stand on
      look = { ...style, fill: color, align: "left" };
      delete look.color;
    }
    if (cell.w >= ARROW * k * 2) arrow(ctx, cell, p, k);
  }
  if (!passes(check, v)) {
    ctx.fillStyle = p.danger;
    ctx.beginPath();
    ctx.moveTo(cell.x + cell.w - 7, cell.y);
    ctx.lineTo(cell.x + cell.w - 1, cell.y);
    ctx.lineTo(cell.x + cell.w - 1, cell.y + 6);
    ctx.fill();
  }
  return look;
}
