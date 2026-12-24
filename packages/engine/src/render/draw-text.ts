import type { NodeOf } from "@arture/schema";
import { fontOf, type Line, layoutText, type Piece, topOf } from "./text";

type Ctx = CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D;

export function drawText(ctx: Ctx, n: NodeOf<"text">) {
  const layout = layoutText(ctx, n);
  const top = topOf(n, layout);
  ctx.textBaseline = "alphabetic";
  const each = (line: Line, draw: (p: Piece, x: number, y: number) => void) => {
    for (const p of line.pieces) {
      if (/^\s+$/.test(p.text) && !p.run.underline) continue;
      ctx.font = fontOf(p.run);
      ctx.letterSpacing = `${p.run.spacing ?? 0}px`;
      const y = top + line.baseline + (p.y ?? 0);
      if (!p.turn) {
        draw(p, p.x, y);
        continue;
      }
      ctx.save();
      ctx.translate(p.x, y);
      ctx.rotate(p.turn);
      draw(p, 0, 0);
      ctx.restore();
    }
  };
  // a line's fills before its outlines, so the next letter does not cut a thick one
  for (const line of layout.lines) {
    each(line, (p, x, y) => {
      ctx.fillStyle = p.run.color;
      ctx.fillText(p.text, x, y);
    });
    for (const s of n.strokes ?? []) {
      if (s.paint.t !== "solid" || s.width <= 0) continue;
      ctx.strokeStyle = s.paint.color;
      ctx.lineWidth = s.width;
      ctx.lineJoin = "round";
      each(line, (p, x, y) => ctx.strokeText(p.text, x, y));
    }
    each(line, (p, x, y) => {
      if (!p.run.underline) return;
      ctx.fillStyle = p.run.color;
      ctx.fillRect(x, y + p.run.size * 0.1, p.w, Math.max(1, p.run.size / 16));
    });
  }
}
