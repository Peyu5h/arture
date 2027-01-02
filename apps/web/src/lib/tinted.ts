import { readTint, recolour, type Tint } from "@arture/assets/tint";

// pictures of the library in the colours people gave them. looking for a colour makes one for
// every step, so only the last few are kept
const kept = new Map<string, HTMLCanvasElement>();
const MOST = 40;

export const isTinted = (ref: string) => ref.startsWith("/assets/library/") && ref.includes("#");

export function tintedFrom(ref: string, { from, to }: Tint, plain: CanvasImageSource) {
  const hit = kept.get(ref);
  if (hit) {
    kept.delete(ref);
    kept.set(ref, hit);
    return hit;
  }
  const { naturalWidth: w, naturalHeight: h } = plain as HTMLImageElement;
  const canvas = document.createElement("canvas");
  Object.assign(canvas, { width: w, height: h });
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx || !w) return plain;
  ctx.drawImage(plain, 0, 0);
  const pixels = ctx.getImageData(0, 0, w, h);
  recolour(pixels.data, from, to);
  ctx.putImageData(pixels, 0, 0);
  kept.set(ref, canvas);
  if (kept.size > MOST) kept.delete(kept.keys().next().value!);
  return canvas;
}

export const tintOf = (ref: string) => (isTinted(ref) ? readTint(ref) : null);
