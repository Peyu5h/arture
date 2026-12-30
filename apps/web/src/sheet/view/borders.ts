import type { Style } from "@arture/sheet";
import { inkFor, type Paint } from "./theme";

export const snap = (v: number, dpr: number) => Math.round(v * dpr) / dpr;
export function fill(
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
export function borders(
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
