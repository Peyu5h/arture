import { loopAt, type Moment } from "../model/motion";
import type { MotionType, Side } from "../model/style";
import type { Ctx } from "./compose";

type Size = { w: number; h: number };
const back = (t: number, power: number) => 1 - (1 - t) ** power;

// how far along something that falls and bounces is
function bounced(t: number) {
  for (const [until, at, top] of [
    [1, 0, 0],
    [2, 1.5, 0.75],
    [2.5, 2.25, 0.9375],
  ] as const)
    if (t < until / 2.75) return 7.5625 * (t - at / 2.75) ** 2 + top;
  return 7.5625 * (t - 2.625 / 2.75) ** 2 + 0.984375;
}
const SIDES: Partial<Record<MotionType, Side>> = { mask: "down", bounce: "up" };
// dark twice on the way to staying on, never fast enough to hurt
const NEON = [0, 0.8, 0.2, 1, 0.55, 1];
const SLATS = 8;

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
  const side = m.from ?? SIDES[type] ?? "left";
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
    case "zoom":
    case "shrink": {
      const k = 1 + (1 - soft) * (type === "zoom" ? -0.55 : 0.6);
      ctx.globalAlpha *= Math.min(1, p * 2.2);
      ctx.scale(k, k);
      break;
    }
    case "spin": {
      const k = Math.max(0.01, soft);
      ctx.globalAlpha *= Math.min(1, p * 3);
      ctx.rotate((1 - soft) * Math.PI * (leaving ? 1.1 : -1.1));
      ctx.scale(k, k);
      break;
    }
    case "bounce": {
      const far = (1 - bounced(p)) * unit * 2;
      ctx.globalAlpha *= Math.min(1, p * 6);
      ctx.translate(across * far, down * far);
      break;
    }
    case "swing": {
      const a = 0.9 * (1 - p) * Math.exp(-2.2 * p) * Math.cos(p * 10);
      ctx.globalAlpha *= Math.min(1, p * 5);
      ctx.translate(0, -size.h / 2);
      ctx.rotate(leaving ? -a : a);
      ctx.translate(0, size.h / 2);
      break;
    }
    case "flip": {
      const a = ((1 - firm) * Math.PI) / 2;
      const [thin, lean] = [Math.max(0.01, Math.cos(a)), Math.sin(a) * 0.22];
      ctx.globalAlpha *= Math.min(1, p * 4);
      // one side further away than the other
      if (down) ctx.transform(1, 0, lean * down, thin, 0, 0);
      else ctx.transform(thin, lean * across, 0, 1, 0, 0);
      break;
    }
    case "jelly": {
      const k = Math.max(0.01, back(Math.min(1, p * 3), 2));
      const d = 0.45 * (1 - p) * Math.exp(-2.5 * p) * Math.cos(p * 16);
      ctx.globalAlpha *= Math.min(1, p * 6);
      ctx.scale(k * (1 + d), k * (1 - d));
      break;
    }
    case "roll":
      ctx.globalAlpha *= Math.min(1, p * 2);
      ctx.translate((1 - firm) * across * unit * 2.4, (1 - firm) * down * unit * 2.4);
      ctx.rotate((1 - firm) * (across || down) * Math.PI);
      break;
    case "neon":
      ctx.globalAlpha *= NEON[Math.floor(p * NEON.length)]!;
      break;
    case "iris":
      ctx.beginPath();
      ctx.arc(0, 0, (Math.hypot(w, h) / 2) * p * p * (3 - 2 * p), 0, Math.PI * 2);
      ctx.clip();
      break;
    case "blinds": {
      const slat = (down ? h : w) / SLATS;
      const wide = slat * p * p * (3 - 2 * p);
      ctx.beginPath();
      for (let i = 0; i < SLATS; i++) {
        const at = i * slat + (across > 0 || down > 0 ? slat - wide : 0);
        if (down) ctx.rect(-w / 2, at - h / 2, w, wide);
        else ctx.rect(at - w / 2, -h / 2, wide, h);
      }
      ctx.clip();
      break;
    }
    case "split": {
      const [ww, hh] = [across ? w * firm : w, down ? h * firm : h];
      window(-ww / 2, -hh / 2, ww, hh);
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
