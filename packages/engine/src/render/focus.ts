// where the interesting part of a photo is: the centroid of edge energy on a small copy,
// pulled a little toward the centre so flat photos stay centred
export function focusPoint(rgba: ArrayLike<number>, w: number, h: number) {
  const luma = new Float32Array(w * h);
  for (let i = 0; i < w * h; i++)
    luma[i] = 0.299 * rgba[i * 4]! + 0.587 * rgba[i * 4 + 1]! + 0.114 * rgba[i * 4 + 2]!;
  let sx = 0;
  let sy = 0;
  let sum = 0;
  for (let y = 1; y < h - 1; y++)
    for (let x = 1; x < w - 1; x++) {
      const i = y * w + x;
      const e = Math.abs(luma[i + 1]! - luma[i - 1]!) + Math.abs(luma[i + w]! - luma[i - w]!);
      // squared so a few strong edges outweigh texture everywhere
      const v = e * e;
      sx += v * x;
      sy += v * y;
      sum += v;
    }
  if (!sum) return { x: 0.5, y: 0.5 };
  const pull = 0.2;
  const round = (n: number) => Math.round(n * 100) / 100;
  return {
    x: round((sx / sum / (w - 1)) * (1 - pull) + 0.5 * pull),
    y: round((sy / sum / (h - 1)) * (1 - pull) + 0.5 * pull),
  };
}
