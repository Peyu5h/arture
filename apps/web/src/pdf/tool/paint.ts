import { corners, type Line, lineAt, type Point } from "@arture/pdf";
import type { PdfSession } from "../session";
import type { Live } from "./gesture";
import { arrowHead, handInk, smooth } from "./shapes";

type Ctx = CanvasRenderingContext2D;

function polygon(ctx: Ctx, points: readonly Point[]) {
  ctx.beginPath();
  for (const { x, y } of points) ctx.lineTo(x, y);
  ctx.closePath();
}

function drawLive(ctx: Ctx, s: PdfSession, live: Live) {
  if (live.kind === "words") return;
  if (live.kind === "box") {
    const { from, to } = live;
    ctx.fillStyle = "#000000";
    ctx.globalAlpha = 0.75;
    ctx.fillRect(from.x, from.y, to.x - from.x, to.y - from.y);
    return;
  }
  const { color, width } = handInk(s.inks[live.tool]);
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  if (live.kind === "ink") {
    if (live.tool === "highlight") ctx.globalCompositeOperation = "multiply";
    ctx.stroke(new Path2D(smooth(live.points, ({ x, y }) => `${x} ${y}`)));
    return;
  }
  const { from, to, tool } = live;
  ctx.beginPath();
  ctx.moveTo(from.x, from.y);
  ctx.lineTo(to.x, to.y);
  if (tool === "arrow") {
    const [a, b] = arrowHead(from, to, width);
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(to.x, to.y);
    ctx.lineTo(b.x, b.y);
  }
  ctx.stroke();
}

const whole = (line: Line) => ({ line, from: 0, to: line.text.length });

// what lies over the page only on the screen: words that are chosen, the line under the pointer,
// what is being drawn
export function paintOver(ctx: Ctx, s: PdfSession, live: Live | null, at: Point | null) {
  const { vp } = s;
  if (!vp) return;
  const { x, y, zoom, dpr } = vp.view;
  const css = getComputedStyle(vp.canvas);
  const accent = css.getPropertyValue("--selection").trim() || "#2563eb";
  ctx.save();
  ctx.setTransform(zoom * dpr, 0, 0, zoom * dpr, -x * zoom * dpr, -y * zoom * dpr);
  if (s.picked.length) {
    ctx.save();
    ctx.fillStyle = accent;
    ctx.globalAlpha = 0.28;
    for (const part of s.picked) {
      polygon(ctx, corners(part));
      ctx.fill();
    }
    ctx.restore();
  }
  if (s.own === "words" && s.near && !vp.state.editing) {
    const under = at && lineAt(s.near.lines, at, 2);
    ctx.strokeStyle = accent;
    for (const line of s.near.lines) {
      polygon(ctx, corners(whole(line), 0.95, 0.3));
      ctx.lineWidth = (line === under ? 1.5 : 1) / zoom;
      ctx.globalAlpha = line === under ? 1 : 0.3;
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }
  if (live) drawLive(ctx, s, live);
  ctx.restore();
}
