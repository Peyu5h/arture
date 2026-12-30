import { isError, type Rect, type Result, type Sheet, type Style, said } from "@arture/sheet";
import { fill, snap } from "./borders";
import type { Pane } from "./layout";
import { fontOf, SIZE, widthOf, wrapped } from "./text";
import { inkFor, inkOn, type Paint } from "./theme";

export const PAD = 6;
export const LINE = 1.35;
export type Item = { r: number; c: number; b: Rect | null; v: Result; style: Style };

export const sideOf = (v: Result, s: Style) =>
  s.align ?? (typeof v === "number" ? "right" : typeof v === "string" ? "left" : "center");

export function words(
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
