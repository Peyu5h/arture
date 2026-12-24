import { applyOps, type Engine } from "@arture/engine";
import { toast } from "@arture/ui";
import { blobs, type LocalFile, localRef } from "@/lib/blobs";
import { cloud, cloudCopy } from "@/lib/cloud-copy";
import { autoFocus } from "@/lib/focus";
import { images } from "@/lib/images";
import { MAX_UPLOAD, UPLOAD_MIME } from "@/server/uploads-schema";
import type { Viewport } from "./viewport";

type At = { clientX: number; clientY: number };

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

export function placeFile(vp: Viewport, engine: Engine, pageId: string, f: LocalFile, at?: At) {
  const page = engine.store.get(pageId);
  if (!page) return;
  const scale = Math.min(1, (page.w * 0.6) / f.width, (page.h * 0.6) / f.height);
  const w = Math.max(1, Math.round(f.width * scale));
  const h = Math.max(1, Math.round(f.height * scale));
  const c = vp.toWorld(at);
  const r = vp.apply("Add image", [
    {
      op: "create",
      id: "tmp_1",
      type: "image",
      parentId: pageId,
      props: {
        name: f.name.replace(/\.\w+$/, "") || "Image",
        x: Math.round(c.x - w / 2),
        y: Math.round(c.y - h / 2),
        w,
        h,
        asset: f.url ?? localRef(f.sha),
        fit: "crop",
        ...(f.focus && { crop: { ...f.focus, zoom: 1 } }),
      },
    },
  ]);
  if (r.ids.tmp_1) {
    vp.setTool("select");
    engine.select([r.ids.tmp_1]);
  }
}

// drop, paste and the upload button all come through here
export async function addFiles(
  vp: Viewport,
  engine: Engine,
  pageId: string,
  files: File[],
  at?: At,
) {
  for (const [i, file] of files.entries()) {
    const rec = await storeFile(file);
    if (typeof rec === "string") {
      toast("Could not add file", { description: rec });
      continue;
    }
    placeFile(
      vp,
      engine,
      pageId,
      rec,
      at && { clientX: at.clientX + i * 24, clientY: at.clientY + i * 24 },
    );
  }
  void sync(engine);
}

// uploads files that only live here, then points every reference in the design at the cloud copy
export async function sync(engine: Engine) {
  for (const f of await blobs.all()) {
    const url = await cloudCopy(f);
    if (url) swapAsset(engine, localRef(f.sha), url);
    else if (cloud.missing.length) return;
  }
}

export function swapAsset(engine: Engine, from: string, to: string) {
  const ops = [...engine.store.all()]
    .filter((n) => n.type === "image" && n.asset === from)
    .map((n) => ({ op: "update", id: n.id, props: { asset: to } }));
  if (!ops.length) return;
  images.alias(from, to);
  // not an edit the user made, so it stays out of undo
  applyOps(engine, { label: "Use cloud copy", ops }, { origin: "migration" });
}
