import { type Engine, renderPage } from "@arture/engine";
import type { Node } from "@arture/schema";
import { images } from "@/lib/images";

const SIZE = 320;

// draws a page to fit `size` px on its long side
export function drawThumbnail(
  engine: Engine,
  pageId: string,
  canvas: HTMLCanvasElement,
  size: number,
  preview?: Map<string, Partial<Node>>,
) {
  const page = engine.store.get(pageId);
  const ctx = canvas.getContext("2d");
  if (!page || !ctx) return false;
  const zoom = size / Math.max(page.w, page.h);
  canvas.width = Math.round(page.w * zoom);
  canvas.height = Math.round(page.h * zoom);
  renderPage(ctx, engine.store, pageId, { x: 0, y: 0, zoom, dpr: 1 }, preview, images.get);
  return true;
}

export function renderThumbnail(engine: Engine, pageId: string) {
  const canvas = document.createElement("canvas");
  return drawThumbnail(engine, pageId, canvas, SIZE) ? canvas.toDataURL("image/webp", 0.8) : null;
}

// keeps the dashboard card in step with the canvas without blocking edits
export function watchThumbnail(
  engine: Engine,
  pageId: string,
  save: (url: string, edited: boolean) => void,
) {
  let timer = 0;
  let edited = false;
  const flush = () => {
    clearTimeout(timer);
    timer = 0;
    const url = renderThumbnail(engine, pageId);
    if (url) save(url, edited);
    edited = false;
  };
  const later = () => {
    clearTimeout(timer);
    timer = window.setTimeout(flush, 800);
  };
  // a design opened and left alone still needs one, and late fonts and images change it
  later();
  const off = engine.store.subscribe(() => {
    edited = true;
    later();
  });
  const offImages = images.onLoad(later);
  document.fonts.addEventListener("loadingdone", later);
  const onHide = () => document.visibilityState === "hidden" && timer && flush();
  document.addEventListener("visibilitychange", onHide);
  return () => {
    off();
    offImages();
    document.fonts.removeEventListener("loadingdone", later);
    document.removeEventListener("visibilitychange", onHide);
    if (timer) flush();
  };
}
