import { images } from "@/lib/images";
import type { PageNode, PdfSession } from "../session";
import type { Off } from "./crop";

// px of the longer side a page is looked at in, and how far from paper a px has to be to count
const LONG = 700;
const INK = 14;
// points left round what is on the page
const ROOM = 18;

// the empty strips round what is on a page; null for one with nothing on it
async function marginsOf(s: PdfSession, page: PageNode): Promise<Off | null> {
  const zoom = LONG / Math.max(page.w, page.h);
  if (page.source) await s.sheets.ready(page.source, zoom);
  const canvas = document.createElement("canvas");
  const [w, h] = [Math.round(page.w * zoom), Math.round(page.h * zoom)];
  Object.assign(canvas, { width: w, height: h });
  const ctx = canvas.getContext("2d", { willReadFrequently: true })!;
  s.draw(ctx, s.engine.store, page.id, { x: 0, y: 0, zoom, dpr: 1 }, undefined, images.get);
  const { data } = ctx.getImageData(0, 0, w, h);
  let [x0, y0, x1, y1] = [w, h, -1, -1];
  for (let y = 0, i = 0; y < h; y++)
    for (let x = 0; x < w; x++, i += 4) {
      const far = Math.max(
        Math.abs(data[i]! - data[0]!),
        Math.abs(data[i + 1]! - data[1]!),
        Math.abs(data[i + 2]! - data[2]!),
      );
      if (far <= INK) continue;
      x0 = Math.min(x0, x);
      x1 = Math.max(x1, x);
      y0 = Math.min(y0, y);
      y1 = y;
    }
  if (x1 < 0) return null;
  const strip = (px: number) => Math.max(0, Math.round(px / zoom - ROOM));
  return [strip(y0), strip(w - 1 - x1), strip(h - 1 - y1), strip(x0)];
}

// the strips that are empty on every one of these pages
export async function sharedMargins(s: PdfSession, pages: readonly PageNode[]) {
  let all: Off | null = null;
  for (const page of pages) {
    const off = await marginsOf(s, page);
    if (off) all = (all ?? off).map((v, i) => Math.min(v, off[i]!)) as Off;
  }
  return all;
}
