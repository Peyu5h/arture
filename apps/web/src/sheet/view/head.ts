import { colName, type Rect, type Sheet } from "@arture/sheet";
import { HEAD, type Layout, type Pane } from "./layout";
import { widthOf } from "./text";
import type { Paint } from "./theme";

// the letters above and the numbers beside, with the chosen ones marked
export function paintHeads(
  ctx: CanvasRenderingContext2D,
  at: Layout,
  p: Paint,
  areas: Rect[],
  dpr: number,
) {
  const { side, w, h } = at;
  const line = 1 / dpr;
  ctx.fillStyle = p.head;
  ctx.fillRect(0, 0, w, HEAD);
  ctx.fillRect(0, 0, side, h);
  ctx.textBaseline = "alphabetic";
  for (const pane of new Map(at.panes.map((x) => [x.c0, x])).values())
    strip(ctx, at, pane, p, areas, line, true);
  for (const pane of new Map(at.panes.map((x) => [x.r0, x])).values())
    strip(ctx, at, pane, p, areas, line, false);
  ctx.fillStyle = p.head;
  ctx.fillRect(0, 0, side, HEAD);
  // choosing all is done from the corner
  ctx.fillStyle = p.strong;
  ctx.beginPath();
  ctx.moveTo(side - 5, HEAD - 5);
  ctx.lineTo(side - 13, HEAD - 5);
  ctx.lineTo(side - 5, HEAD - 13);
  ctx.fill();
  ctx.fillRect(0, HEAD - line, w, line);
  ctx.fillRect(side - line, 0, line, h);
}

function strip(
  ctx: CanvasRenderingContext2D,
  at: Layout,
  pane: Pane,
  p: Paint,
  areas: Rect[],
  line: number,
  across: boolean,
) {
  const { sheet, k, side } = at;
  const track = across ? sheet.colTrack : sheet.rowTrack;
  const [from, to] = across ? [pane.c0, pane.c1] : [pane.r0, pane.r1];
  ctx.save();
  ctx.beginPath();
  if (across) ctx.rect(pane.x, 0, pane.w, HEAD);
  else ctx.rect(0, pane.y, side, pane.h);
  ctx.clip();
  let gone = false;
  for (let i = from; i <= to; i++) {
    const size = track.sizeOf(i) * k;
    const px = track.start(i) * k + (across ? pane.dx : pane.dy);
    if (!size) {
      gone = true;
      continue;
    }
    const hit = areas.find((b) => (across ? i >= b.c0 && i <= b.c1 : i >= b.r0 && i <= b.r1));
    if (hit) {
      ctx.fillStyle = isWhole(hit, sheet, across) ? p.headAll : p.headOn;
      if (across) ctx.fillRect(px, 0, size, HEAD);
      else ctx.fillRect(0, px, side, size);
    }
    // the edge after it; a double one where some are hidden
    ctx.fillStyle = p.line;
    if (across) ctx.fillRect(Math.round(px + size) - line, 0, line, HEAD);
    else ctx.fillRect(0, Math.round(px + size) - line, side, line);
    if (gone) {
      ctx.fillStyle = p.muted;
      if (across) ctx.fillRect(Math.round(px) - 2, 5, 3, HEAD - 10);
      else ctx.fillRect(5, Math.round(px) - 2, side - 10, 3);
      gone = false;
    }
    const text = across ? colName(i) : String(i + 1);
    const font = `${hit ? 500 : 400} 11px Figures, ${p.family}`;
    const wide = widthOf(text, font);
    if (across ? size < wide + 2 : size < 9) continue;
    ctx.font = font;
    ctx.fillStyle = hit ? p.fg : p.muted;
    if (across) ctx.fillText(text, px + (size - wide) / 2, HEAD / 2 + 4);
    else ctx.fillText(text, (side - wide) / 2, px + size / 2 + 4);
  }
  ctx.restore();
}
const isWhole = (b: Rect, s: Sheet, across: boolean) =>
  across ? b.r0 === 0 && b.r1 >= s.rows.count - 1 : b.c0 === 0 && b.c1 >= s.cols.count - 1;
