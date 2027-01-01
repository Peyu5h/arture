import type { Repack } from "@arture/pdf/write";

// about 150 dots an inch on a page of letter size
const LONG = 1650;
const QUALITY = 0.72;

// a picture drawn smaller, as a jpeg
export const repack: Repack = async (shot) => {
  const { w, h } = shot;
  const k = Math.min(1, LONG / Math.max(w, h));
  let from: Blob | ImageData;
  if ("jpeg" in shot) from = new Blob([shot.jpeg as BlobPart], { type: "image/jpeg" });
  else {
    from = new ImageData(w, h);
    for (let i = 0, p = 0; i < w * h * 3; i += 3, p += 4) {
      from.data.set(shot.rgb.subarray(i, i + 3), p);
      from.data[p + 3] = 255;
    }
  }
  // as a pdf reads them: no turning by what the camera wrote, no colour profile
  const plain = { imageOrientation: "none", colorSpaceConversion: "none" } as const;
  const image = await createImageBitmap(from, plain).catch(() => null);
  if (!image) return null;
  const canvas = new OffscreenCanvas(Math.round(w * k), Math.round(h * k));
  const ctx = canvas.getContext("2d")!;
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
  image.close();
  const blob = await canvas.convertToBlob({ type: "image/jpeg", quality: QUALITY });
  return {
    bytes: new Uint8Array(await blob.arrayBuffer()),
    w: canvas.width,
    h: canvas.height,
  };
};
