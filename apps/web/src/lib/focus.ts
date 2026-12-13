import { focusPoint, sourceSize } from "@arture/engine";

// 64px on the long side is enough to find the subject and costs well under a millisecond
export function autoFocus(src: CanvasImageSource) {
  const s = sourceSize(src);
  if (!s.w || !s.h) return { x: 0.5, y: 0.5 };
  const k = 64 / Math.max(s.w, s.h);
  const w = Math.max(3, Math.round(s.w * k));
  const h = Math.max(3, Math.round(s.h * k));
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const ctx = c.getContext("2d", { willReadFrequently: true });
  if (!ctx) return { x: 0.5, y: 0.5 };
  ctx.drawImage(src, 0, 0, w, h);
  try {
    return focusPoint(ctx.getImageData(0, 0, w, h).data, w, h);
  } catch {
    // a photo from a host without cors taints the canvas
    return { x: 0.5, y: 0.5 };
  }
}
