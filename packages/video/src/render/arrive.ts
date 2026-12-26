import { loopAt, type Moment } from "../model/motion";
import type { Ctx } from "./compose";

type Size = { w: number; h: number };
const back = (t: number, power: number) => 1 - (1 - t) ** power;

// canvas pixels for one of ours; blurs and shadows are measured in the former
export function pixel(ctx: Ctx) {
  const m = ctx.getTransform();
  return Math.hypot(m.a, m.b);
}

// draws something centred on the origin on its way in or out. `unit` is the measure it moves by
export function arrive(ctx: Ctx, m: Moment | null, size: Size, unit: number, draw: () => void) {
  if (!m || m.p >= 1) return draw();
  const { p, leaving, type } = m;
  if (p <= 0) return;
  const soft = back(p, 3);
  const firm = back(p, 4);
  const side = m.from ?? (type === "mask" ? "down" : "left");
  const across = side === "left" ? -1 : side === "right" ? 1 : 0;
  const down = side === "up" ? -1 : side === "down" ? 1 : 0;
  // letters reach a little out of the box they are measured in
  const more = unit * 0.12;
  const [w, h] = [size.w + more * 2, size.h + more * 2];
  const window = (x: number, y: number, ww: number, hh: number) => {
    ctx.beginPath();
    ctx.rect(x, y, ww, hh);
    ctx.clip();
  };
  ctx.save();
  switch (type) {
    case "rise":
      ctx.globalAlpha *= soft;
      // up into place, and on upwards when it leaves
      ctx.translate(0, (1 - soft) * unit * (leaving ? -0.6 : 0.6));
      break;
    case "slide":
      ctx.globalAlpha *= Math.min(1, p * 2);
      ctx.translate((1 - firm) * across * unit * 2, (1 - firm) * down * unit * 2);
      break;
    case "pop": {
      // a little past full size and back
      const k = Math.max(0.01, 1 + 2.7 * (p - 1) ** 3 + 1.7 * (p - 1) ** 2);
      ctx.globalAlpha *= Math.min(1, p * 4);
      ctx.scale(k, k);
      break;
    }
    case "blur": {
      ctx.globalAlpha *= soft;
      const by = (1 - soft) * unit * 0.3 * pixel(ctx);
      // where the browser cannot blur, it only fades
      if (by > 0.2) ctx.filter = `blur(${by.toFixed(2)}px)`;
      break;
    }
    case "mask":
      window(-w / 2, -h / 2, w, h);
      ctx.translate((1 - firm) * across * w, (1 - firm) * down * h);
      break;
    case "wipe":
    case "draw": {
      const k = p * p * (3 - 2 * p);
      const [ww, hh] = [across ? w * k : w, down ? h * k : h];
      window(across > 0 ? w / 2 - ww : -w / 2, down > 0 ? h / 2 - hh : -h / 2, ww, hh);
      break;
    }
    // what only words can do is a fade for the rest
    default:
      ctx.globalAlpha *= p;
  }
  draw();
  ctx.restore();
}

// moves the origin to where a loop has got to
export function sway(ctx: Ctx, loop: Parameters<typeof loopAt>[0], at: number, unit: number) {
  if (!loop) return;
  const now = loopAt(loop, at);
  ctx.translate(now.x * unit, now.y * unit);
  ctx.rotate((now.turn * Math.PI) / 180);
  ctx.scale(now.scale, now.scale);
  ctx.globalAlpha *= now.alpha;
}
