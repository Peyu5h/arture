import type { EffectType } from "../model/effect";
import type { Size } from "../model/frame";
import { type Join, SHADED } from "../model/transition";
import type { Ctx } from "./compose";
import { lumaMask } from "./luma";
import { turnPage } from "./page";
import { layOver } from "./picture";
import { type Draw, over, sheet, soften } from "./sheets";
import { clamp, smooth, uncover } from "./uncover";

type Edges = readonly [number, number];

// draws two clips on the way from one to the other; `p` goes from 0 to 1
export function transit(
  ctx: Ctx,
  { type, side }: Pick<Join, "type" | "side">,
  p: number,
  size: Size,
  out: Draw,
  into: Draw,
) {
  const { w, h } = size;
  // the line between the two falls on a whole pixel, or the background would show through it
  const px = ctx.canvas.width / w;
  const whole = (v: number) => Math.round(v * px) / px;
  const from = side ?? (type === "wipe" ? "left" : "right");
  const flat = from === "left" || from === "right";
  const long = flat ? w : h;
  const e = whole(smooth(p) * long);
  // one clip, moved along the way it goes and seen only between two edges of the frame
  const pane = (draw: Draw, by: number, [a, b]: Edges) => {
    ctx.save();
    ctx.beginPath();
    if (flat) ctx.rect(a, 0, b - a, h);
    else ctx.rect(0, a, w, b - a);
    ctx.clip();
    ctx.translate(flat ? by : 0, flat ? 0 : by);
    draw(ctx);
    ctx.restore();
  };
  // the new clip has the end of the frame it comes from
  const ahead = from === "left" || from === "up";
  const [old, fresh]: readonly [Edges, Edges] = ahead
    ? [
        [e, long],
        [0, e],
      ]
    : [
        [0, long - e],
        [long - e, long],
      ];
  const move = ahead ? 1 : -1;
  const still = move * (e - long);
  switch (type) {
    case "crossfade":
      return dissolve(ctx, p, out, into);
    case "fade-black":
      return through(ctx, p, "#000000", out, into);
    case "fade-white":
      return through(ctx, p, "#ffffff", out, into);
    case "slide":
      pane(out, 0, old);
      return pane(into, still, fresh);
    case "push":
      pane(out, move * e, old);
      return pane(into, still, fresh);
    case "wipe":
      pane(out, 0, old);
      return pane(into, 0, fresh);
    case "split": {
      const half = whole(long / 2);
      const by = whole(smooth(p) * (long - half));
      pane(into, 0, [half - by, half + by]);
      pane(out, -by, [0, half - by]);
      return pane(out, by, [half + by, long]);
    }
    case "zoom": {
      const near = (draw: Draw, by: number) => about(draw, size, 1 + 1.6 * by ** 2);
      return dissolve(ctx, smooth(clamp((p - 0.3) / 0.4)), near(out, p), near(into, 1 - p));
    }
    case "blur": {
      const soft = (draw: Draw, by: number) => (c: Ctx) => {
        draw(c);
        soften(c, 1 + by * by * 40 * px);
      };
      const mid = smooth(clamp((p - 0.25) / 0.5));
      return dissolve(ctx, mid, soft(out, clamp(p * 2)), soft(into, clamp((1 - p) * 2)));
    }
    case "luma": {
      const mask = lumaMask(sheet(0, ctx, out).canvas, p);
      return masked(ctx, out, into, (c) => c.drawImage(mask, 0, 0, w, h));
    }
    case "whip":
      return whip(ctx, p, move, flat, out, into);
    case "page":
      return turnPage(ctx, p, size, out, into);
    case "spin": {
      const far = (Math.hypot(w, h) / Math.min(w, h) - 1) * 0.9;
      // near enough that no corner of it comes into view
      const turn = (draw: Draw, by: number) =>
        about(draw, size, 1 + Math.abs(Math.sin(by * 2)) * far, by);
      const mid = smooth(clamp((p - 0.38) / 0.24));
      return dissolve(ctx, mid, turn(out, 1.1 * p ** 2), turn(into, -1.1 * (1 - p) ** 2));
    }
    case "flip": {
      const a = smooth(p) * Math.PI;
      const near = 1 - 0.18 * Math.sin(a);
      const thin = Math.max(0.004, Math.abs(Math.cos(a)));
      const lean = Math.sin(a) * 0.16 * (a < Math.PI / 2 ? 1 : -1);
      ctx.save();
      ctx.translate(w / 2, h / 2);
      if (flat) ctx.transform(thin * near, lean, 0, near, 0, 0);
      else ctx.transform(near, 0, lean, thin * near, 0, 0);
      ctx.translate(-w / 2, -h / 2);
      (p < 0.5 ? out : into)(ctx);
      return ctx.restore();
    }
    case "glitch":
    case "mosaic":
    case "burn":
    case "ripple":
    case "shake":
    case "rush":
      return shook(ctx, SHADED[type], p, out, into);
    default:
      return masked(ctx, out, into, (c) => uncover(c, type, smooth(p), size, flat));
  }
}

// a clip larger than it is and turned, around the middle of the frame
const about =
  (draw: Draw, { w, h }: Size, scale: number, turn = 0): Draw =>
  (c) => {
    c.save();
    c.translate(w / 2, h / 2);
    c.rotate(turn);
    c.scale(scale, scale);
    c.translate(-w / 2, -h / 2);
    draw(c);
    c.restore();
  };

// one picture gives way to the other while an effect is at its strongest
function shook(ctx: Ctx, effect: EffectType, p: number, out: Draw, into: Draw) {
  const amount = 100 * (1 - Math.abs(1 - 2 * p)) ** 0.7;
  const one = sheet(5, ctx);
  const mid = smooth(clamp((p - 0.4) / 0.2));
  dissolve(one, mid, out, into);
  layOver(one, [{ type: effect, amount }], 0.3 + p);
  over(ctx, () => ctx.drawImage(one.canvas, 0, 0));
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

// all the way to a colour and back out of it
function through(ctx: Ctx, p: number, color: string, out: Draw, into: Draw) {
  const one = sheet(0, ctx, p < 0.5 ? out : into);
  over(one, () => {
    one.globalCompositeOperation = "source-atop";
    one.globalAlpha = 1 - Math.abs(1 - 2 * p);
    one.fillStyle = color;
    one.fillRect(0, 0, one.canvas.width, one.canvas.height);
  });
  over(ctx, () => ctx.drawImage(one.canvas, 0, 0));
}

// the new clip where `paint` covers and the old one everywhere else; soft edges are shares of each
function masked(ctx: Ctx, out: Draw, into: Draw, paint: Draw) {
  const cover = (c: Ctx, how: GlobalCompositeOperation) => {
    c.save();
    c.globalCompositeOperation = how;
    c.fillStyle = "#000";
    paint(c);
    c.restore();
  };
  const sum = sheet(1, ctx, out);
  cover(sum, "destination-out");
  const one = sheet(0, ctx, into);
  cover(one, "destination-in");
  over(sum, () => {
    sum.globalCompositeOperation = "lighter";
    sum.drawImage(one.canvas, 0, 0);
  });
  over(ctx, () => ctx.drawImage(sum.canvas, 0, 0));
}

// both on one strip that is pulled past so fast that it smears
function whip(ctx: Ctx, p: number, move: number, flat: boolean, out: Draw, into: Draw) {
  const [a, b] = [sheet(0, ctx, out), sheet(2, ctx, into)];
  const { width, height } = ctx.canvas;
  const long = flat ? width : height;
  const place = (t: number) => (t < 0.5 ? 8 * t ** 4 : 1 - 8 * (1 - t) ** 4);
  // what a shutter open for a sixth of the way would see
  const [first, last] = [place(clamp(p - 0.08)), place(clamp(p + 0.08))];
  const n = Math.max(1, Math.min(16, Math.ceil((last - first) * 40)));
  // fills the steps between one picture of it and the next
  for (const c of [a, b]) soften(c, ((last - first) * long) / n, flat ? "across" : "down");
  over(ctx, () => {
    for (let i = 0; i < n; i++) {
      const at = Math.round(long * (n > 1 ? first + ((last - first) * i) / (n - 1) : place(p)));
      // each one over the rest by its share comes to their average
      ctx.globalAlpha = 1 / (i + 1);
      for (const [pic, by] of [
        [a, move * at],
        [b, move * (at - long)],
      ] as const)
        ctx.drawImage(pic.canvas, flat ? by : 0, flat ? 0 : by);
    }
  });
}
