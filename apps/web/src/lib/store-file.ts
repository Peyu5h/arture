import { MAX_UPLOAD, UPLOAD_MIME } from "@/server/uploads-schema";
import { blobs, type LocalFile } from "./blobs";
import { autoFocus } from "./focus";

const hex = (b: ArrayBuffer) =>
  [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, "0")).join("");

export const isImageFile = (f: File) => UPLOAD_MIME.includes(f.type);

// stores the file in this browser, then returns its record; the cloud copy follows in sync()
export async function storeFile(f: File): Promise<LocalFile | string> {
  if (!isImageFile(f)) return `${f.name || "This file"} is not a PNG, JPG, WebP, GIF or AVIF image`;
  if (f.size > MAX_UPLOAD) return `${f.name} is over 20 MB`;
  const sha = hex(await crypto.subtle.digest("SHA-256", await f.arrayBuffer()));
  const known = await blobs.get(sha);
  if (known) return known;
  const bmp = await createImageBitmap(f).catch(() => null);
  if (!bmp) return `${f.name} could not be read as an image`;
  const rec: LocalFile = {
    sha,
    blob: f,
    name: f.name.slice(0, 200),
    mime: f.type,
    bytes: f.size,
    width: bmp.width,
    height: bmp.height,
    focus: autoFocus(bmp),
    createdAt: Date.now(),
  };
  bmp.close();
  await blobs.put(rec);
  return rec;
}
