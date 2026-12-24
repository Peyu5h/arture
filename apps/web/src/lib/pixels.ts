import { sourceSize } from "@arture/engine";

// a small copy of a picture's pixels, `side` on the long edge
export function sample(src: CanvasImageSource, side: number) {
  const s = sourceSize(src);
  if (!s.w || !s.h) return null;
  const k = side / Math.max(s.w, s.h);
  const c = document.createElement("canvas");
  c.width = Math.max(3, Math.round(s.w * k));
  c.height = Math.max(3, Math.round(s.h * k));
  const ctx = c.getContext("2d", { willReadFrequently: true });
  if (!ctx) return null;
  ctx.drawImage(src, 0, 0, c.width, c.height);
  try {
    return ctx.getImageData(0, 0, c.width, c.height);
  } catch {
    // a photo from a host without cors taints the canvas
    return null;
  }
}
type Pixels = Pick<ImageData, "data" | "width" | "height">;

export const seeThrough = ({ data }: Pixels) => data.some((v, i) => i % 4 === 3 && v < 250);

// where a cut-out has anything on it, as fractions of the picture; null when nothing is left
export function subjectBox({ data, width, height }: Pixels) {
  let [left, top, right, bottom] = [width, height, -1, -1];
  for (let y = 0; y < height; y++)
    for (let x = 0; x < width; x++) {
      if (data[(y * width + x) * 4 + 3]! < 16) continue;
      left = Math.min(left, x);
      right = Math.max(right, x);
      top = Math.min(top, y);
      bottom = Math.max(bottom, y);
    }
  if (right < 0) return null;
  // a pixel of room, since one of these covers several of the picture's own
  const [x, y] = [Math.max(0, left - 1) / width, Math.max(0, top - 1) / height];
  return {
    x,
    y,
    w: Math.min(width, right + 2) / width - x,
    h: Math.min(height, bottom + 2) / height - y,
  };
}

// how far the most changed spot of two pictures is apart, 0 to 255
export function mostChanged(a: Pixels, b: Pixels) {
  let most = 0;
  for (let i = 0; i < Math.min(a.data.length, b.data.length); i += 4) {
    const apart = [0, 1, 2].reduce((s, k) => s + Math.abs(a.data[i + k]! - b.data[i + k]!), 0);
    most = Math.max(most, apart / 3);
  }
  return most;
}
