import { localRef } from "@/lib/blobs";
import { storeFile } from "@/lib/store-file";
import { lend } from "../tools";

export type OwnPhoto = { id: string; w: number; h: number };
const SEEN = 900;
const pictures = new Map<string, string>();
// what the agent and the person are shown of it
export const pictureOf = (id = "") => pictures.get(id);

// a photo or logo of theirs, kept in this browser and ready to be placed by its id
export async function ownPhoto(file: File): Promise<OwnPhoto | string> {
  const kept = await storeFile(file);
  if (typeof kept === "string") return kept;
  const { sha, blob, width: w, height: h, url } = kept;
  const id = `own-${sha.slice(0, 10)}`;
  lend(id, url ?? localRef(sha));
  const k = Math.min(1, SEEN / Math.max(w, h));
  const canvas = Object.assign(document.createElement("canvas"), {
    width: Math.round(w * k),
    height: Math.round(h * k),
  });
  const ctx = canvas.getContext("2d")!;
  // a logo is often see-through
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  const bmp = await createImageBitmap(blob);
  ctx.drawImage(bmp, 0, 0, canvas.width, canvas.height);
  bmp.close();
  pictures.set(id, canvas.toDataURL("image/jpeg", 0.8));
  return { id, w, h };
}
