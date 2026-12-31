import { extent, type Layer, matrixOf, type Raster, resizeCanvas, SIDE, swap } from "@arture/photo";
import type { PhotoEdit } from "@arture/schema";
import { DOING } from "@/editor/edit-buttons";
import { localRef } from "@/lib/blobs";
import { editPhoto } from "@/lib/edit-photo";
import { storeFile } from "@/lib/store-file";
import { rasterSize } from "./choose/shapes";
import { encode, render } from "./export/render";
import { keepPicture } from "./files";
import { only } from "./paint/stamp";
import { trial } from "./reading";
import type { Session } from "./session";

const no = (error: string) => ({ ok: false as const, error });
type Box = { x: number; y: number; w: number; h: number };

export const canRetouch = (l: Layer | undefined): l is Layer =>
  l?.type === "picture" || l?.type === "paint";

const isPainted = (s: Session, l: Layer) => l.type === "paint" || s.photo.pixels(l.id).size > 0;

// a layer with what was painted on it, as a picture as large as the whole
async function drawn(s: Session, id: string) {
  const as = only(s, [id], { develop: undefined });
  const canvas = await render(
    s,
    1,
    undefined,
    undefined,
    (_, v) => trial(s, as, (r) => r.read(v))!,
  );
  const file = await storeFile(new File([await encode(canvas, "png", 100)], "layer.png"));
  return typeof file === "string" ? file : { asset: localRef(file.sha) };
}

// what our cloud makes of the picture of a layer, put in its place as one step
export async function retouch(s: Session, id: string, wish: PhotoEdit) {
  const l = s.photo.layer(id);
  if (!canRetouch(l)) return no("Only a picture can be retouched. Choose one first.");
  if (s.busy) return no("Something else is being worked out. Wait for it to end.");
  if (s.photo.mask(id) && (isPainted(s, l) || wish.edit === "expand"))
    return no("Turn this layer into pixels first: its mask would not fit the new picture.");
  const stop = new AbortController();
  s.stop = () => stop.abort();
  s.set("busy", DOING[wish.edit]);
  try {
    return await made(s, l, wish, stop.signal);
  } catch {
    return no("The retouched picture could not be used. Try again.");
  } finally {
    s.stop = null;
    s.set("busy", null);
  }
}

// the picture of a layer as our cloud changed it
async function edited(s: Session, l: Layer, wish: PhotoEdit, off: AbortSignal) {
  const painted = isPainted(s, l);
  const from = l.type === "picture" && !painted ? l : await drawn(s, l.id);
  if (typeof from === "string") return no(from);
  const got = await editPhoto(from.asset, wish, off);
  if (!got.ok) return got;
  return { ok: true as const, painted, blob: await (await fetch(got.url)).blob() };
}

async function made(s: Session, l: Layer, wish: PhotoEdit, off: AbortSignal) {
  const { photo } = s;
  const got = await edited(s, l, wish, off);
  if (!got.ok) return got;
  const { painted } = got;
  // a mask is counted in the px of its layer, so there they have to stay as many
  const blob = photo.mask(l.id) ? await sized(got.blob, l.size) : got.blob;
  const kept = await keepPicture(new File([blob], `${l.name}.png`, { type: blob.type }));
  if (typeof kept === "string") return no(kept);
  if (!photo.layer(l.id)) return no("The layer was deleted while it was being retouched.");
  const whole = { x: 0, y: 0, ...photo.size };
  const old: Box = painted ? whole : l;
  const src = painted ? photo.size : { w: l.size[0], h: l.size[1] };
  photo.edit(() => {
    const { x, y, w, h } = wish.edit === "expand" ? grown(s, old, src, kept) : old;
    const plain = painted && { rotation: 0, flip: undefined };
    swap(photo, l.id, kept.asset, { x, y, w, h, size: [kept.w, kept.h], ...plain });
  });
  if (photo.size.w !== whole.w || photo.size.h !== whole.h) s.camera.fit(photo.size);
  return { ok: true as const };
}

// what a picture is of, as a selection
export async function subject(s: Session, id: string) {
  const l = s.photo.layer(id);
  if (!canRetouch(l)) return no("Only a picture has a subject. Choose one first.");
  if (s.busy) return no("Something else is being worked out. Wait for it to end.");
  const stop = new AbortController();
  s.stop = () => stop.abort();
  s.set("busy", "Looking for the subject");
  try {
    const got = await edited(s, l, { edit: "cutout" }, stop.signal);
    if (!got.ok) return got;
    const raster = await shadowOf(s, got.painted ? null : l, got.blob);
    return extent(raster)
      ? { ok: true as const, raster }
      : no("No clear subject was found in this picture.");
  } catch {
    return no("The subject could not be looked for. Try again.");
  } finally {
    s.stop = null;
    s.set("busy", null);
  }
}
// where a cut-out picture of a layer covers the whole one
async function shadowOf({ photo }: Session, l: Layer | null, blob: Blob): Promise<Raster> {
  const { w, h, k } = rasterSize(photo.size);
  const image = await createImageBitmap(blob);
  const ctx = new OffscreenCanvas(w, h).getContext("2d", { willReadFrequently: true })!;
  const at = l ?? { x: 0, y: 0, ...photo.size, rotation: 0 };
  const [a, b, c, d, e, f] = matrixOf(at, [image.width, image.height]);
  ctx.setTransform(a * k, b * k, c * k, d * k, e * k, f * k);
  ctx.drawImage(image, 0, 0);
  image.close();
  const { data } = ctx.getImageData(0, 0, w, h);
  return { w, h, data: Uint8Array.from({ length: w * h }, (_, i) => data[i * 4 + 3]!) };
}

async function sized(blob: Blob, [w, h]: readonly [number, number]) {
  const image = await createImageBitmap(blob, { resizeWidth: w, resizeHeight: h });
  const canvas = new OffscreenCanvas(w, h);
  canvas.getContext("2d")!.drawImage(image, 0, 0);
  image.close();
  return canvas.convertToBlob();
}

// the picture as it was stays where it is, in the middle of the larger one. when it was all there
// is to see, there is more to see now
function grown({ photo }: Session, old: Box, src: { w: number; h: number }, out: typeof src): Box {
  const k = Math.min(out.w / src.w, out.h / src.h);
  const w = (out.w / k) * (old.w / src.w);
  const h = (out.h / k) * (old.h / src.h);
  const { size } = photo;
  const all = Math.abs(old.x) + Math.abs(old.y) < 1 && old.w >= size.w && old.h >= size.h;
  if (all && Math.max(w, h) <= SIDE) {
    resizeCanvas(photo, Math.round(w), Math.round(h));
    return { x: 0, y: 0, ...photo.size };
  }
  return { x: old.x - (w - old.w) / 2, y: old.y - (h - old.h) / 2, w, h };
}
