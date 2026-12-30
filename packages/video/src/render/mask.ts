import type { Size } from "../model/frame";
import type { Mask } from "../model/mask";
import type { Ctx } from "./compose";

const POINTS = 5;

// the outline of a mask over a picture this large, whose middle is at 0,0
export function trace(ctx: Ctx, m: Mask, { w, h }: Size) {
  const [mw, mh] = [m.w * w, m.h * h];
  // past every corner, however it is turned
  const far = 3 * (w + h);
  ctx.save();
  ctx.translate(m.x * w, m.y * h);
  ctx.rotate((m.turn * Math.PI) / 180);
  ctx.beginPath();
  if (m.shape === "ellipse") ctx.ellipse(0, 0, mw / 2, mh / 2, 0, 0, Math.PI * 2);
  else if (m.shape === "box") ctx.rect(-mw / 2, -mh / 2, mw, mh);
  else if (m.shape === "line") ctx.rect(-far, -far, far * 2, far);
  else if (m.shape === "band") ctx.rect(-far, -mh / 2, far * 2, mh);
  else if (m.shape === "star")
    for (let i = 0; i < POINTS * 2; i++) {
      const a = (i * Math.PI) / POINTS - Math.PI / 2;
      const r = i % 2 ? 0.2 : 0.5;
      ctx.lineTo(Math.cos(a) * r * mw, Math.sin(a) * r * mh);
    }
  else {
    const [x, y] = [mw / 2, mh / 2];
    ctx.moveTo(0, y);
    ctx.bezierCurveTo(-x * 1.5, y * 0.1, -x * 1.05, -y * 1.35, 0, -y * 0.5);
    ctx.bezierCurveTo(x * 1.05, -y * 1.35, x * 1.5, y * 0.1, 0, y);
  }
  ctx.closePath();
  ctx.restore();
}
