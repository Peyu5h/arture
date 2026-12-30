import { images } from "@/lib/images";
import { localDocs } from "@/lib/local-docs";
import type { PdfSession } from "./session";

const LONG = 320;

// keeps the card on the dashboard in step with the first page
export function watchThumbnail(s: PdfSession) {
  let timer = 0;
  let edited = false;
  const paint = () => {
    timer = 0;
    const [page] = s.pages;
    if (!page) return;
    const zoom = LONG / Math.max(page.w, page.h);
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(page.w * zoom);
    canvas.height = Math.round(page.h * zoom);
    const ctx = canvas.getContext("2d")!;
    s.draw(ctx, s.engine.store, page.id, { x: 0, y: 0, zoom, dpr: 1 }, undefined, images.get);
    localDocs.setThumb(s.id, canvas.toDataURL("image/webp", 0.8));
    // opening alone is no edit, so it does not move the file to the top
    if (edited)
      localDocs.update(s.id, { w: Math.round(page.w), h: Math.round(page.h), blank: undefined });
    edited = false;
  };
  const later = () => {
    clearTimeout(timer);
    timer = window.setTimeout(paint, 800);
  };
  const offs = [
    s.onDraw(later),
    s.engine.store.subscribe(() => {
      edited = true;
      later();
    }),
  ];
  return () => {
    for (const off of offs) off();
    if (!timer) return;
    clearTimeout(timer);
    paint();
  };
}
