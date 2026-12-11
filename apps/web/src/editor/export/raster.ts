import { type Engine, renderPage } from "@arture/engine";
import { images } from "@/lib/images";
import type { Out } from "./files";

export type RasterFormat = "png" | "jpg" | "webp";
const MIME = { png: "image/png", jpg: "image/jpeg", webp: "image/webp" } as const;
// browsers refuse canvases much past this many pixels
const MAX_PIXELS = 16384 * 16384 * 0.25;

export async function rasterPage(
  engine: Engine,
  pageId: string,
  name: string,
  o: { format: RasterFormat; scale: number; transparent: boolean },
): Promise<Out> {
  const page = engine.store.get(pageId)!;
  const scale = Math.min(o.scale, Math.sqrt(MAX_PIXELS / (page.w * page.h)));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(page.w * scale);
  canvas.height = Math.round(page.h * scale);
  const ctx = canvas.getContext("2d")!;
  await images.ready(engine);
  const clear = o.transparent && o.format !== "jpg";
  const preview = new Map(clear ? [[pageId, { background: "transparent" }]] : []);
  renderPage(ctx, engine.store, pageId, { x: 0, y: 0, zoom: scale, dpr: 1 }, preview, images.get);
  const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, MIME[o.format], 0.92));
  if (!blob) throw new Error(`could not encode ${o.format}`);
  return { name: `${name}.${o.format}`, blob };
}
