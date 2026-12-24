import type { Effect, Gradient, NodeOf, Paint } from "@arture/schema";

type Ctx = CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D;

// solid and gradient paints over a w by h box; image paints are drawn by image nodes
export function paintStyle(ctx: Ctx, p: Paint | string, w: number, h: number) {
  if (typeof p === "string") return p;
  if (p.t === "solid") return p.color;
  if (p.t === "image") return null;
  const g =
    p.t === "linear"
      ? linear(ctx, p, w, h)
      : ctx.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, Math.max(w, h) / 2);
  for (const s of p.stops) g.addColorStop(s.o, s.c);
  return g;
}

// css angle convention: 90 runs left to right, 180 top to bottom
export function gradientLine(p: Gradient, w: number, h: number) {
  const a = (((p.angle ?? 90) - 90) * Math.PI) / 180;
  const half = (Math.abs(w * Math.cos(a)) + Math.abs(h * Math.sin(a))) / 2;
  const dx = Math.cos(a) * half;
  const dy = Math.sin(a) * half;
  return { x1: w / 2 - dx, y1: h / 2 - dy, x2: w / 2 + dx, y2: h / 2 + dy };
}
function linear(ctx: Ctx, p: Gradient, w: number, h: number) {
  const { x1, y1, x2, y2 } = gradientLine(p, w, h);
  return ctx.createLinearGradient(x1, y1, x2, y2);
}

// shadow and filter values are in device pixels, so they follow the current zoom by hand
// each shadow gets its own pass, cast by the node's silhouette drawn far off the page, so a fill and a
// stroke make one shadow and several shadows stack; then the node itself is drawn without one
export function drawWithEffects(
  ctx: Ctx,
  effects: readonly Effect[],
  silhouette: () => void,
  draw: () => void,
) {
  const m = ctx.getTransform();
  const k = Math.hypot(m.a, m.b);
  const blurs = effects.flatMap((e) => (e.t === "blur" ? [`blur(${e.r * k}px)`] : []));
  if (blurs.length) ctx.filter = blurs.join(" ");
  const far = 1e5;
  for (const e of effects) {
    if (e.t !== "shadow") continue;
    ctx.save();
    ctx.shadowColor = e.color;
    ctx.shadowBlur = e.blur * k;
    ctx.shadowOffsetX = e.x * k + m.a * far;
    ctx.shadowOffsetY = e.y * k + m.b * far;
    ctx.translate(-far, 0);
    silhouette();
    ctx.restore();
  }
  draw();
  ctx.filter = "none";
}

// photo tones as a filter list, which canvas and svg both read
export function adjustFilter(a: NodeOf<"image">["adjust"]) {
  if (!a) return "";
  const { gray = 0, brightness = 1, contrast = 1, saturate = 1 } = a;
  return [
    gray && `grayscale(${gray})`,
    brightness !== 1 && `brightness(${brightness})`,
    contrast !== 1 && `contrast(${contrast})`,
    saturate !== 1 && `saturate(${saturate})`,
  ]
    .filter(Boolean)
    .join(" ");
}

// source rect for drawImage: fill stretches, fit letterboxes, crop covers around a focus point
export function fitRect(
  sw: number,
  sh: number,
  w: number,
  h: number,
  fit: "fill" | "fit" | "crop",
  crop?: { x: number; y: number; zoom: number },
) {
  if (fit === "fill" || !sw || !sh) return { sx: 0, sy: 0, sw, sh, dx: 0, dy: 0, dw: w, dh: h };
  if (fit === "fit") {
    const k = Math.min(w / sw, h / sh);
    return {
      sx: 0,
      sy: 0,
      sw,
      sh,
      dx: (w - sw * k) / 2,
      dy: (h - sh * k) / 2,
      dw: sw * k,
      dh: sh * k,
    };
  }
  const { x = 0.5, y = 0.5, zoom = 1 } = crop ?? {};
  const k = Math.max(w / sw, h / sh) * zoom;
  const cw = w / k;
  const ch = h / k;
  const at = (f: number, c: number, s: number) => Math.min(s - c, Math.max(0, f * s - c / 2));
  return { sx: at(x, cw, sw), sy: at(y, ch, sh), sw: cw, sh: ch, dx: 0, dy: 0, dw: w, dh: h };
}

export function sourceSize(src: CanvasImageSource) {
  if ("naturalWidth" in src) return { w: src.naturalWidth, h: src.naturalHeight };
  if ("videoWidth" in src) return { w: src.videoWidth, h: src.videoHeight };
  const s = src as { width: number | SVGAnimatedLength; height: number | SVGAnimatedLength };
  return typeof s.width === "number" && typeof s.height === "number"
    ? { w: s.width, h: s.height }
    : { w: 0, h: 0 };
}
