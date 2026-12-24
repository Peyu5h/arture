import type { JSONContent } from "@tiptap/core";
import { designShot } from "../designs";
import { pictureUrl } from "../pictures";
import type { Cover } from "../session";
import type { Shot, Shots } from "./docx-out";

export const walk = (n: JSONContent, fn: (n: JSONContent) => void) => {
  fn(n);
  for (const c of n.content ?? []) walk(c, fn);
};

// the file behind a picture or a design, or null when it cannot be reached
export async function fileOf(n: JSONContent): Promise<Blob | null> {
  if (n.type === "design") return (await designShot(n.attrs!.id))?.blob ?? null;
  const url = await pictureUrl(n.attrs!.src, n.attrs!.url);
  if (!url) return null;
  const r = await fetch(url).catch(() => null);
  return r?.ok ? r.blob() : null;
}

const WORD: Record<string, Shot["type"]> = {
  "image/png": "png",
  "image/jpeg": "jpg",
  "image/gif": "gif",
};

// word reads png, jpg and gif; anything else is drawn again as a png
async function shotOf(blob: Blob, crop?: { ratio: number; y: number }): Promise<Shot | null> {
  const bmp = await createImageBitmap(blob).catch(() => null);
  if (!bmp) return null;
  const type = WORD[blob.type];
  if (type && !crop)
    return { data: new Uint8Array(await blob.arrayBuffer()), type, w: bmp.width, h: bmp.height };
  const w = Math.min(bmp.width, 2400);
  const k = w / bmp.width;
  const h = crop ? Math.min(bmp.height * k, w / crop.ratio) : bmp.height * k;
  const canvas = new OffscreenCanvas(w, Math.round(h));
  const top = crop ? (bmp.height * k - h) * crop.y : 0;
  canvas.getContext("2d")!.drawImage(bmp, 0, -top, w, bmp.height * k);
  const out = await canvas.convertToBlob(
    crop ? { type: "image/jpeg", quality: 0.9 } : { type: "image/png" },
  );
  return {
    data: new Uint8Array(await out.arrayBuffer()),
    type: crop ? "jpg" : "png",
    w: canvas.width,
    h: canvas.height,
  };
}

export async function shotsFor(doc: JSONContent): Promise<Shots> {
  const all: JSONContent[] = [];
  walk(doc, (n) => {
    if (n.type === "picture" || n.type === "design") all.push(n);
  });
  const shots: Shots = new Map();
  await Promise.all(
    all.map(async (n) => {
      const file = await fileOf(n);
      const shot = file && (await shotOf(file));
      if (shot) shots.set(n, shot);
    }),
  );
  return shots;
}

export async function coverShot(cover: Cover | null) {
  if (!cover) return null;
  const file = await fileOf({ type: "picture", attrs: { src: cover.src, url: cover.url } });
  return file && shotOf(file, { ratio: 3.4, y: cover.y });
}
