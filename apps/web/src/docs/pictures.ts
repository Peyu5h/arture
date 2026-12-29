import { blobs, LOCAL_PREFIX, localRef } from "@/lib/blobs";
import { cloudCopy } from "@/lib/cloud-copy";
import { storeFile } from "@/lib/store-file";
import type { Page } from "./session";

export type PictureAttrs = {
  // a file in this browser, or a web address
  src: string;
  // its cloud copy, for a browser that does not have the file
  url: string | null;
  alt: string;
  w: number;
  h: number;
  // percent of the column
  width: number;
};

const urls = new Map<string, string>();

// where the browser can load a picture from, or null when it is nowhere to be found
export async function pictureUrl(src: string, url?: string | null) {
  if (!src.startsWith(LOCAL_PREFIX)) return src;
  const known = urls.get(src);
  if (known) return known;
  const f = await blobs.get(src.slice(LOCAL_PREFIX.length)).catch(() => undefined);
  if (!f) return url ?? null;
  const made = URL.createObjectURL(f.blob);
  urls.set(src, made);
  return made;
}

const NAME = /\.\w+$/;
// a small picture starts small instead of being blown up
const COLUMN = 640;
const startWidth = (w: number) => Math.max(20, Math.min(100, Math.round((w / COLUMN) * 100)));

export async function storePicture(file: File): Promise<PictureAttrs | string> {
  const f = await storeFile(file);
  if (typeof f === "string") return f;
  return {
    src: localRef(f.sha),
    url: f.url ?? null,
    alt: file.name === "image.png" ? "" : file.name.replace(NAME, "").replace(/[-_]+/g, " "),
    w: f.width,
    h: f.height,
    width: startWidth(f.width),
  };
}

// asks for the cloud copy of a stored file; quiet when there is no server
export async function backUp(src: string) {
  const f = src.startsWith(LOCAL_PREFIX) && (await blobs.get(src.slice(LOCAL_PREFIX.length)));
  return f ? cloudCopy(f) : undefined;
}

// shown at once; its cloud copy follows, unless another one was chosen meanwhile
export async function coverWith(page: Page, src: string) {
  page.setCover({ src, y: 0.5 });
  const url = await backUp(src);
  const now = page.cover();
  if (url && now?.src === src) page.setCover({ ...now, url });
}

// pasted pages and word files carry pictures inside their text; they become stored files
export async function storeInline(root: ParentNode) {
  await Promise.all(
    [...root.querySelectorAll<HTMLImageElement>("img")].map(async (img) => {
      const src = img.getAttribute("src") ?? "";
      if (/^(https?:|local:)/.test(src)) return;
      const blob = /^data:image\//.test(src) ? await (await fetch(src)).blob() : null;
      const at = blob && (await storePicture(new File([blob], "image.png", { type: blob.type })));
      if (!at || typeof at === "string") return img.remove();
      img.setAttribute("src", at.src);
      img.setAttribute("width", String(at.w));
      img.setAttribute("height", String(at.h));
    }),
  );
}
