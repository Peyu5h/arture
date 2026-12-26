import type { ClipOf } from "../model/schema";
import type { Ctx } from "./compose";

const paths = new Map<string, Path2D>();
function pathOf(d: string) {
  let p = paths.get(d);
  if (!p) {
    if (paths.size > 60) paths.clear();
    p = new Path2D(d);
    paths.set(d, p);
  }
  return p;
}

// centred on the origin, at the clip's own size
export function drawShape(ctx: Ctx, c: ClipOf<"shape">) {
  const { w, h, stroke } = c;
  ctx.save();
  ctx.translate(-w / 2, -h / 2);
  let path: Path2D | undefined;
  let k = 1;
  if (c.shape === "path") {
    if (!c.d) return ctx.restore();
    const [bw, bh] = c.box ?? [100, 100];
    path = pathOf(c.d);
    ctx.scale(w / bw, h / bh);
    // the width of a line is ours, not the drawing's
    k = Math.sqrt((w * h) / (bw * bh));
  } else {
    ctx.beginPath();
    if (c.shape === "ellipse") ctx.ellipse(w / 2, h / 2, w / 2, h / 2, 0, 0, Math.PI * 2);
    else ctx.roundRect(0, 0, w, h, Math.min(c.radius ?? 0, w / 2, h / 2));
  }
  if (c.color) {
    ctx.fillStyle = c.color;
    const rule = c.evenodd ? "evenodd" : "nonzero";
    if (path) ctx.fill(path, rule);
    else ctx.fill();
  }
  if (stroke?.width) {
    ctx.strokeStyle = stroke.color;
    ctx.lineWidth = stroke.width / k;
    ctx.lineJoin = path ? "round" : "miter";
    ctx.lineCap = "round";
    if (path) ctx.stroke(path);
    else ctx.stroke();
  }
  ctx.restore();
}
