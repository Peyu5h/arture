import type { Rect } from "@arture/sheet";
import { readBy } from "../editing";
import type { Session } from "../session";
import type { Box, Layout, Pane } from "./layout";
import type { Paint } from "./theme";

// what a drag in progress adds
export type Drag = {
  // where a fill would reach
  fill?: Rect;
  // a row or column that is being made wider or taller, as px of the window
  resize?: { across: boolean; at: number };
  // where moved rows or columns would land
  drop?: { across: boolean; at: number };
};

// what lies over the cells of one part of the view: choices, formulas' areas, the copied edge
export function paintMarks(
  ctx: CanvasRenderingContext2D,
  s: Session,
  at: Layout,
  pane: Pane,
  p: Paint,
  drag: Drag,
  time: number,
) {
  const { sel } = s;
  const o = s.editing.open;
  const seen = (b: Rect) => {
    const box = at.box(b);
    const out =
      box.x > pane.x + pane.w ||
      box.y > pane.y + pane.h ||
      box.x + box.w < pane.x ||
      box.y + box.h < pane.y;
    return out ? null : box;
  };
  const away = o && o.sheet !== s.sheet.id;
  if (!s.chart && !away) {
    const m = s.sheet.mergeAt(sel.at.r, sel.at.c);
    const active = at.box(m ?? { r0: sel.at.r, r1: sel.at.r, c0: sel.at.c, c1: sel.at.c });
    for (const b of sel.areas) {
      const box = seen(b);
      if (!box) continue;
      const one = b.r0 === b.r1 && b.c0 === b.c1;
      const single = one || (m && m.r0 === b.r0 && m.r1 === b.r1 && m.c0 === b.c0 && m.c1 === b.c1);
      if (!single || sel.areas.length > 1) {
        // the cell that is typed into stays clear
        ctx.fillStyle = p.wash;
        ctx.beginPath();
        ctx.rect(box.x - 1, box.y - 1, box.w, box.h);
        if (b === s.area) ctx.rect(active.x, active.y, active.w - 1, active.h - 1);
        ctx.fill("evenodd");
      }
      if (sel.areas.length > 1 || o) frame(ctx, box, pane, p.select, 1);
      else frame(ctx, box, pane, p.select, 2);
    }
    if (!o) frame(ctx, active, pane, p.select, 2);
    if (!o && sel.areas.length === 1) handle(ctx, at.box(s.area), p);
  }
  for (const { b, tone } of readBy(s)) {
    const box = seen(b);
    if (!box) continue;
    const color = p.tones[tone]!;
    ctx.globalAlpha = p.dark ? 0.16 : 0.09;
    ctx.fillStyle = color;
    ctx.fillRect(box.x, box.y, box.w - 1, box.h - 1);
    ctx.globalAlpha = 1;
    frame(ctx, box, pane, color, 1.5);
  }
  if (s.clip?.sheet === s.sheet.id) {
    const box = seen(s.clip.from);
    if (box) {
      ctx.setLineDash([5, 4]);
      ctx.lineDashOffset = -(time / 60) % 9;
      frame(ctx, box, pane, p.select, 1.5);
      ctx.setLineDash([]);
    }
  }
  if (drag.fill) {
    const box = seen(drag.fill);
    ctx.setLineDash([3, 3]);
    if (box) frame(ctx, box, pane, p.muted, 1);
    ctx.setLineDash([]);
  }
}

function frame(ctx: CanvasRenderingContext2D, b: Box, pane: Pane, color: string, t: number) {
  ctx.strokeStyle = color;
  ctx.lineWidth = t;
  // the line sits on the hairlines around the cells, or inside where the part of the view begins
  const o = t === 2 ? 0 : 0.5;
  const from = (at: number, edge: number) => {
    const line = Math.round(at) - 1 + o;
    return Math.abs(at - edge) < 1 ? Math.ceil(edge) + t / 2 : line;
  };
  const [x, y] = [from(b.x, pane.x), from(b.y, pane.y)];
  const right = Math.round(b.x) + Math.round(b.w) - o;
  const low = Math.round(b.y) + Math.round(b.h) - o;
  ctx.strokeRect(x, y, right - x, low - y);
}
export const HANDLE = 7;
function handle(ctx: CanvasRenderingContext2D, b: Box, p: Paint) {
  const [x, y] = [
    Math.round(b.x + b.w) - HANDLE / 2 - 0.5,
    Math.round(b.y + b.h) - HANDLE / 2 - 0.5,
  ];
  ctx.fillStyle = p.bg;
  ctx.fillRect(x - 1, y - 1, HANDLE + 2, HANDLE + 2);
  ctx.fillStyle = p.select;
  ctx.fillRect(x, y, HANDLE, HANDLE);
}

export function paintGuides(ctx: CanvasRenderingContext2D, at: Layout, drag: Drag, p: Paint) {
  const { resize, drop } = drag;
  const g = resize ?? drop;
  if (!g) return;
  ctx.fillStyle = p.select;
  const t = drop ? 3 : 1;
  if (g.across) ctx.fillRect(Math.round(g.at) - Math.ceil(t / 2), 0, t, at.h);
  else ctx.fillRect(0, Math.round(g.at) - Math.ceil(t / 2), at.w, t);
}
