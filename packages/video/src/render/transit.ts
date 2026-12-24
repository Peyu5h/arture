import type { TransitionType } from "../model/schema";
import type { Ctx } from "./compose";

type Draw = (ctx: Ctx) => void;

const smooth = (t: number) => t * t * (3 - 2 * t);
const clamp = (t: number) => Math.max(0, Math.min(1, t));

// draws two clips on the way from one to the other; `p` goes from 0 to 1
export function transit(
  ctx: Ctx,
  type: TransitionType,
  p: number,
  { w, h }: { w: number; h: number },
  out: Draw,
  into: Draw,
) {
  // the line between the two falls on a whole pixel, or the background would show through it
  const px = ctx.canvas.width / w;
  const e = Math.round(smooth(p) * w * px) / px;
  // one clip, moved sideways and seen only between two edges of the frame
  const pane = (draw: Draw, by: number, from: number, to: number) => {
    ctx.save();
    ctx.beginPath();
    ctx.rect(from, 0, to - from, h);
    ctx.clip();
    ctx.translate(by, 0);
    draw(ctx);
    ctx.restore();
  };
  switch (type) {
    case "crossfade":
      return dissolve(ctx, p, out, into);
    case "fade-black": {
      const one = sheet(0, ctx, p < 0.5 ? out : into);
      over(one, () => {
        one.globalCompositeOperation = "source-atop";
        one.globalAlpha = 1 - Math.abs(1 - 2 * p);
        one.fillStyle = "#000";
        one.fillRect(0, 0, one.canvas.width, one.canvas.height);
      });
      return over(ctx, () => ctx.drawImage(one.canvas, 0, 0));
    }
    case "slide":
      pane(out, 0, 0, w - e);
      return pane(into, w - e, w - e, w);
    case "push":
      pane(out, -e, 0, w - e);
      return pane(into, w - e, w - e, w);
    case "wipe":
      pane(out, 0, e, w);
      return pane(into, 0, 0, e);
    case "zoom": {
      const near = (draw: Draw, k: number) => (c: Ctx) => {
        c.save();
        c.translate(w / 2, h / 2);
        c.scale(k, k);
        c.translate(-w / 2, -h / 2);
        draw(c);
        c.restore();
      };
      const mid = smooth(clamp((p - 0.3) / 0.4));
      return dissolve(ctx, mid, near(out, 1 + 1.6 * p ** 2), near(into, 1 + 1.6 * (1 - p) ** 2));
    }
  }
}

// adds a share of each, so where both are solid nothing behind them shows
function dissolve(ctx: Ctx, p: number, out: Draw, into: Draw) {
  const sum = sheet(1, ctx);
  for (const [draw, share] of [
    [out, 1 - p],
    [into, p],
  ] as const) {
    if (!share) continue;
    const one = sheet(0, ctx, draw);
    over(sum, () => {
      sum.globalCompositeOperation = "lighter";
      sum.globalAlpha = share;
      sum.drawImage(one.canvas, 0, 0);
    });
  }
  over(ctx, () => ctx.drawImage(sum.canvas, 0, 0));
}

// in canvas pixels, leaving the context as it was
function over(ctx: Ctx, draw: () => void) {
  ctx.save();
  ctx.resetTransform();
  draw();
  ctx.restore();
}

const sheets: OffscreenCanvasRenderingContext2D[] = [];

// a clear canvas like the one being drawn to; there are only ever two
function sheet(i: number, like: Ctx, draw?: Draw) {
  sheets[i] ??= new OffscreenCanvas(1, 1).getContext("2d")!;
  const ctx = sheets[i];
  const { width, height } = like.canvas;
  if (ctx.canvas.width !== width || ctx.canvas.height !== height)
    Object.assign(ctx.canvas, { width, height });
  else over(ctx, () => ctx.clearRect(0, 0, width, height));
  ctx.setTransform(like.getTransform());
  draw?.(ctx);
  return ctx;
}
