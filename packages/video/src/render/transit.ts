import type { EffectType } from "../model/effect";
import { type Join, SHADED } from "../model/transition";
import type { Ctx } from "./compose";
import { lumaMask } from "./luma";
import { trace } from "./mask";
import { turnPage } from "./page";
import { layOver } from "./picture";
import { type Draw, over, sheet, soften } from "./sheets";

const smooth = (t: number) => t * t * (3 - 2 * t);
type Edges = readonly [number, number];
const clamp = (t: number) => Math.max(0, Math.min(1, t));

// draws two clips on the way from one to the other; `p` goes from 0 to 1
export function transit(
  ctx: Ctx,
  { type, side }: Pick<Join, "type" | "side">,
  p: number,
  size: { w: number; h: number },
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
    case "blur": {
      const soft = (draw: Draw, by: number) => (c: Ctx) => {
        draw(c);
        soften(c, 1 + by * by * 40 * px);
      };
      const mid = smooth(clamp((p - 0.25) / 0.5));
      return dissolve(ctx, mid, soft(out, clamp(p * 2)), soft(into, clamp((1 - p) * 2)));
    }
    case "circle":
      return masked(ctx, out, into, (c) => {
        const r = (smooth(p) * Math.hypot(w, h)) / 2;
        c.beginPath();
        c.arc(w / 2, h / 2, r, 0, Math.PI * 2);
        c.fill();
      });
    case "clock":
      return masked(ctx, out, into, (c) => {
        const top = -Math.PI / 2;
        c.beginPath();
        c.moveTo(w / 2, h / 2);
        c.arc(w / 2, h / 2, Math.hypot(w, h), top, top + smooth(p) * Math.PI * 2);
        c.fill();
      });
    case "luma": {
      const mask = lumaMask(sheet(0, ctx, out).canvas, p);
      return masked(ctx, out, into, (c) => c.drawImage(mask, 0, 0, w, h));
    }
    case "whip":
      return whip(ctx, p, move, flat, out, into);
    case "page":
      return turnPage(ctx, p, size, out, into);
    case "spin": {
      const turn = (draw: Draw, by: number) => (c: Ctx) => {
        c.save();
        c.translate(w / 2, h / 2);
        // near enough that no corner of it comes into view
        const k = 1 + Math.abs(Math.sin(by * 2)) * (Math.hypot(w, h) / Math.min(w, h) - 1) * 0.9;
        c.rotate(by);
        c.scale(k, k);
        c.translate(-w / 2, -h / 2);
        draw(c);
        c.restore();
      };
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
    case "blinds":
      return masked(ctx, out, into, (c) => {
        const slat = long / SLATS;
        c.beginPath();
        for (let i = 0; i < SLATS; i++) {
          const at = whole(i * slat);
          const wide = whole(slat * smooth(p)) + (p > 0.98 ? 1 : 0);
          if (flat) c.rect(at, 0, wide, h);
          else c.rect(0, at, w, wide);
        }
        c.fill();
      });
    case "tiles":
      return masked(ctx, out, into, (c) => {
        const tall = Math.max(2, Math.round((ROWS * h) / Math.min(w, h)));
        const across = Math.max(2, Math.round((ROWS * w) / Math.min(w, h)));
        c.beginPath();
        for (let i = 0; i < tall * across; i++) {
          // scattered, and the same each time it is drawn
          const late = (i * 0.618034) % 1;
          const k = smooth(clamp((p * 1.4 - late) / 0.4));
          const [tw, th] = [w / across, h / tall];
          const [x, y] = [((i % across) + 0.5) * tw, (Math.floor(i / across) + 0.5) * th];
          const [a, b] = [whole(x - (tw * k) / 2), whole(y - (th * k) / 2)];
          if (k) c.rect(a, b, whole(x + (tw * k) / 2) - a, whole(y + (th * k) / 2) - b);
        }
        c.fill();
      });
    case "heart":
    case "star":
      return masked(ctx, out, into, (c) => {
        // until its inside is as large as the frame
        const k = smooth(p) ** 1.5 * (type === "star" ? 6 : 4);
        const side = (Math.max(w, h) * k) / 2;
        c.translate(w / 2, h / 2);
        trace(c, { ...SHAPE, shape: type, w: side / w, h: side / h }, size);
        c.fill();
      });
    default:
      return shook(ctx, SHADED[type], p, out, into);
  }
}

const SLATS = 8;
const ROWS = 5;
const SHAPE = { x: 0, y: 0, turn: 0, soft: 0, out: false };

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
