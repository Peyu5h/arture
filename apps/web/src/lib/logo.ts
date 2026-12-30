import type { BrandKit } from "@arture/schema";
import { logoColours } from "./logo-colours";
import { sample } from "./pixels";
import { storeFile } from "./store-file";

const WIDE = 1600;
// a drawing becomes pixels, which every canvas, export and model can take
async function pixelsOf(file: File) {
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    const k = WIDE / Math.max(img.naturalWidth, img.naturalHeight);
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(img.naturalWidth * k);
    canvas.height = Math.round(img.naturalHeight * k);
    canvas.getContext("2d")?.drawImage(img, 0, 0, canvas.width, canvas.height);
    const png = await new Promise<Blob | null>((r) => canvas.toBlob(r));
    return png && new File([png], file.name.replace(/svg$/i, "png"), { type: png.type });
  } catch {
    return null;
  } finally {
    URL.revokeObjectURL(url);
  }
}

// a logo of theirs, kept in this browser, and the colours it is made of
export async function readLogo(file: File): Promise<Partial<BrandKit> | string> {
  const flat = file.type === "image/svg+xml" ? await pixelsOf(file) : file;
  if (!flat) return `${file.name} could not be read as an image`;
  const kept = await storeFile(flat);
  if (typeof kept === "string") return kept;
  const { sha, blob, width: w, height: h } = kept;
  const bmp = await createImageBitmap(blob);
  const pixels = sample(bmp, 200);
  bmp.close();
  const colors = pixels ? logoColours(pixels) : [];
  return { logo: { sha, w, h }, ...(colors.length && { colors }) };
}
