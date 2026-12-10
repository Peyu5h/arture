import { type Engine, renderPage } from "@arture/engine";
import { images } from "@/lib/images";

const SIZE = 320;

// draws a page to fit `size` px on its long side
export function drawThumbnail(
  engine: Engine,
  pageId: string,
  canvas: HTMLCanvasElement,
  size: number,
) {
  const page = engine.store.get(pageId);
  const ctx = canvas.getContext("2d");
  if (!page || !ctx) return false;
  const zoom = size / Math.max(page.w, page.h);
  canvas.width = Math.round(page.w * zoom);
  canvas.height = Math.round(page.h * zoom);
  renderPage(ctx, engine.store, pageId, { x: 0, y: 0, zoom, dpr: 1 }, undefined, images.get);
  return true;
}

export function renderThumbnail(engine: Engine, pageId: string) {
  const canvas = document.createElement("canvas");
  return drawThumbnail(engine, pageId, canvas, SIZE) ? canvas.toDataURL("image/webp", 0.8) : null;
}

// keeps the dashboard card in step with the canvas without blocking edits
export function watchThumbnail(engine: Engine, pageId: string, save: (url: string) => void) {
  let timer = 0;
  const flush = () => {
    clearTimeout(timer);
    timer = 0;
    const url = renderThumbnail(engine, pageId);
    if (url) save(url);
  };
  const off = engine.store.subscribe(() => {
    clearTimeout(timer);
    timer = window.setTimeout(flush, 800);
  });
  const onHide = () => document.visibilityState === "hidden" && timer && flush();
  document.addEventListener("visibilitychange", onHide);
  return () => {
    off();
    document.removeEventListener("visibilitychange", onHide);
    if (timer) flush();
  };
}
