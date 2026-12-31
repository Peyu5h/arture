// how much darker than the paper something is before it counts as ink, and before it is all ink
const [FAINT, FULL] = [0.12, 0.4];
const LONG = 1200;

// a photo of a signature without its paper, cut down to the ink; null when there is none
export async function inkOnly(photo: ImageBitmap): Promise<File | null> {
  const k = Math.min(1, LONG / Math.max(photo.width, photo.height));
  const canvas = new OffscreenCanvas(Math.round(photo.width * k), Math.round(photo.height * k));
  const { width: w, height: h } = canvas;
  const ctx = canvas.getContext("2d", { willReadFrequently: true })!;
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, w, h);
  ctx.drawImage(photo, 0, 0, w, h);
  const image = ctx.getImageData(0, 0, w, h);
  const { data } = image;
  const light = new Uint8Array(w * h);
  const count = new Uint32Array(256);
  for (let i = 0; i < light.length; i++) {
    const at = i * 4;
    light[i] = data[at]! * 0.3 + data[at + 1]! * 0.59 + data[at + 2]! * 0.11;
    count[light[i]!]!++;
  }
  // most of the picture is paper, so its middle brightness is that of the paper
  let paper = 0;
  for (let n = 0; n < light.length / 2; paper++) n += count[paper]!;
  let [left, top, right, bottom] = [w, h, -1, -1];
  for (let i = 0; i < light.length; i++) {
    const darker = 1 - light[i]! / Math.max(1, paper);
    const ink = Math.min(1, Math.max(0, (darker - FAINT) / (FULL - FAINT)));
    data[i * 4 + 3] = Math.round(ink * 255);
    if (ink < 0.5) continue;
    const [x, y] = [i % w, Math.floor(i / w)];
    [left, top] = [Math.min(left, x), Math.min(top, y)];
    [right, bottom] = [Math.max(right, x), Math.max(bottom, y)];
  }
  if (right < 0) return null;
  const out = new OffscreenCanvas(right - left + 1, bottom - top + 1);
  out.getContext("2d")!.putImageData(image, -left, -top);
  return new File([await out.convertToBlob({ type: "image/png" })], "Signature.png", {
    type: "image/png",
  });
}
