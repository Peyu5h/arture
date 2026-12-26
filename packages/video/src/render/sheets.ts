import type { Ctx } from "./compose";

export type Draw = (ctx: Ctx) => void;

// in canvas pixels, leaving the context as it was
export function over(ctx: Ctx, draw: () => void) {
  ctx.save();
  ctx.resetTransform();
  draw();
  ctx.restore();
}

const sheets: OffscreenCanvasRenderingContext2D[] = [];
const made = (i: number) => {
  sheets[i] ??= new OffscreenCanvas(1, 1).getContext("2d")!;
  return sheets[i];
};

// a clear canvas like the one being drawn to; there are only ever a few, used again each frame
export function sheet(i: number, like: Ctx, draw?: Draw) {
  const ctx = made(i);
  const { width, height } = like.canvas;
  if (ctx.canvas.width !== width || ctx.canvas.height !== height)
    Object.assign(ctx.canvas, { width, height });
  else over(ctx, () => ctx.clearRect(0, 0, width, height));
  ctx.setTransform(like.getTransform());
  draw?.(ctx);
  return ctx;
}

// blurs a sheet by making it smaller step by step and larger again, which every browser does fast.
// `by` is how many times smaller it gets, one way only when it should smear
export function soften(ctx: Ctx, by: number, way?: "across" | "down") {
  if (by <= 1.05) return;
  const { width, height } = ctx.canvas;
  const steps = Math.ceil(Math.log2(by));
  const step = by ** (1 / steps);
  const spare = [3, 4].map((i) => {
    const s = made(i);
    // half is the largest it is ever asked to hold, and a little for slow steps
    if (s.canvas.width < width || s.canvas.height < height)
      Object.assign(s.canvas, { width, height });
    return s;
  });
  let from: Ctx = ctx;
  let size = [width, height] as const;
  const sizes = [size];
  const next = (to: Ctx, [w, h]: readonly [number, number]) => {
    const [sw, sh] = size;
    const source = from;
    over(to, () => {
      to.globalCompositeOperation = "copy";
      to.beginPath();
      to.rect(0, 0, w, h);
      to.clip();
      to.drawImage(source.canvas, 0, 0, sw, sh, 0, 0, w, h);
    });
    from = to;
    size = [w, h];
  };
  for (let i = 0; i < steps; i++) {
    const less = (n: number, side: typeof way) =>
      way && way !== side ? n : Math.max(1, Math.round(n / step));
    const small = [less(size[0], "across"), less(size[1], "down")] as [number, number];
    next(spare[i % 2]!, small);
    sizes.push(small);
  }
  for (let i = steps - 1; i > 0; i--) next(from === spare[0] ? spare[1]! : spare[0]!, sizes[i]!);
  next(ctx, sizes[0]!);
}
