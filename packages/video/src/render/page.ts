import type { Ctx } from "./compose";
import type { Draw } from "./sheets";

const TILT = 0.16;

// the old clip lifts at its right edge and is turned over to the left
export function turnPage(
  ctx: Ctx,
  p: number,
  { w, h }: { w: number; h: number },
  out: Draw,
  into: Draw,
) {
  const e = p * p * (3 - 2 * p);
  // far enough past either side for a fold that leans
  const lean = TILT * (1 - e);
  const room = (h / 2) * Math.tan(lean) + 1;
  const fold = w + room - e * (w + room * 2);
  const far = w + h;
  const half = (from: number, to: number) => {
    ctx.beginPath();
    ctx.rect(from, -far, to - from, far * 2);
    ctx.clip();
  };
  // in the page's own place again, from the fold
  const home = () => {
    ctx.rotate(-lean);
    ctx.translate(-fold, -h / 2);
  };
  const shade = (from: number, to: number, dark: number) => {
    const g = ctx.createLinearGradient(from, 0, to, 0);
    g.addColorStop(0, `rgba(0,0,0,${dark})`);
    g.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = g;
    ctx.fillRect(Math.min(from, to), -far, Math.abs(to - from), far * 2);
  };
  const turned = w - fold;

  into(ctx);
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 0, w, h);
  ctx.clip();
  ctx.translate(fold, h / 2);
  ctx.rotate(lean);
  // the shadow it throws on the new one
  shade(0, w * 0.12, 0.45 * Math.min(1, turned / (w * 0.1)));
  ctx.save();
  half(-far, 0);
  ctx.save();
  home();
  out(ctx);
  ctx.restore();
  ctx.restore();
  // and the back of it, lying on what is left of the old
  ctx.save();
  half(-far, 0);
  ctx.scale(-1, 1);
  shade(turned, turned + w * 0.05, 0.3);
  ctx.save();
  home();
  ctx.beginPath();
  ctx.rect(0, 0, w, h);
  ctx.clip();
  out(ctx);
  ctx.fillStyle = "rgba(244,243,240,0.86)";
  ctx.fillRect(0, 0, w, h);
  ctx.restore();
  ctx.globalAlpha = 0.6;
  shade(0, Math.max(1, Math.min(turned, w * 0.16)), 0.4);
  ctx.restore();
  ctx.restore();
}
