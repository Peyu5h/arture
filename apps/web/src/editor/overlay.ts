import type { Box } from "./geometry";

const HANDLE = 8;
export type Overlay = {
  page: Box | null;
  // where the printer cuts, inside a page with bleed
  trim: Box | null;
  hover: Box | null;
  selected: Box[];
  handles: [number, number][];
  create: Box | null;
  guides: { x?: number | undefined; y?: number | undefined };
};

// selection chrome in screen pixels, drawn over the rendered page
export function drawOverlay(ctx: CanvasRenderingContext2D, css: CSSStyleDeclaration, o: Overlay) {
  const sel = css.getPropertyValue("--selection").trim() || "#3b82f6";
  const rect = (b: Box) =>
    ctx.strokeRect(Math.round(b.x) + 0.5, Math.round(b.y) + 0.5, Math.round(b.w), Math.round(b.h));
  ctx.lineWidth = 1;
  if (o.page) {
    ctx.strokeStyle = css.getPropertyValue("--border").trim() || "#ddd";
    const p = o.page;
    ctx.strokeRect(
      Math.round(p.x) - 0.5,
      Math.round(p.y) - 0.5,
      Math.round(p.w) + 1,
      Math.round(p.h) + 1,
    );
  }
  if (o.trim) {
    ctx.strokeStyle = "#808080";
    ctx.setLineDash([4, 4]);
    rect(o.trim);
    ctx.setLineDash([]);
  }
  ctx.strokeStyle = sel;
  if (o.hover) {
    ctx.globalAlpha = 0.6;
    rect(o.hover);
    ctx.globalAlpha = 1;
  }
  for (const b of o.selected) rect(b);
  ctx.fillStyle = css.getPropertyValue("--canvas-page").trim() || "#fff";
  for (const [hx, hy] of o.handles) {
    ctx.fillRect(hx - HANDLE / 2, hy - HANDLE / 2, HANDLE, HANDLE);
    ctx.strokeRect(hx - HANDLE / 2 + 0.5, hy - HANDLE / 2 + 0.5, HANDLE - 1, HANDLE - 1);
  }
  if (o.create) {
    ctx.fillStyle = sel;
    ctx.globalAlpha = 0.08;
    ctx.fillRect(o.create.x, o.create.y, o.create.w, o.create.h);
    ctx.globalAlpha = 1;
    rect(o.create);
  }
  const { width, height } = ctx.canvas;
  ctx.beginPath();
  if (o.guides.x !== undefined) {
    ctx.moveTo(Math.round(o.guides.x) + 0.5, 0);
    ctx.lineTo(Math.round(o.guides.x) + 0.5, height);
  }
  if (o.guides.y !== undefined) {
    ctx.moveTo(0, Math.round(o.guides.y) + 0.5);
    ctx.lineTo(width, Math.round(o.guides.y) + 0.5);
  }
  ctx.stroke();
}
