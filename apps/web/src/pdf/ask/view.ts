import { images } from "@/lib/images";
import type { PageNode, PdfSession } from "../session";

const LONG = 1400;

// a page as it is now, as a jpeg sharp enough to read
export async function view(s: PdfSession, page: PageNode) {
  const zoom = Math.min(2, LONG / Math.max(page.w, page.h));
  const { view: seen } = s.vp ?? {};
  // no less sharp than it is on the screen, since that shows the same drawing
  const scale = Math.max(zoom, seen ? seen.zoom * seen.dpr : 0);
  if (page.source) await s.sheets.ready(page.source, scale).catch(() => undefined);
  await images.ready(s.engine);
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(page.w * zoom);
  canvas.height = Math.round(page.h * zoom);
  const ctx = canvas.getContext("2d")!;
  s.draw(ctx, s.engine.store, page.id, { x: 0, y: 0, zoom, dpr: 1 }, undefined, images.get);
  return canvas.toDataURL("image/jpeg", 0.8);
}
