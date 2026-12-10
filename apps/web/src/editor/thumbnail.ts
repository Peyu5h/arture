import { type Engine, renderPage } from "@arture/engine";
import { images } from "@/lib/images";

const SIZE = 320;

export function renderThumbnail(engine: Engine, pageId: string) {
  const page = engine.store.get(pageId);
  if (!page) return null;
  const zoom = SIZE / Math.max(page.w, page.h);
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(page.w * zoom);
  canvas.height = Math.round(page.h * zoom);
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;
  renderPage(ctx, engine.store, pageId, { x: 0, y: 0, zoom, dpr: 1 }, undefined, images.get);
  return canvas.toDataURL("image/webp", 0.8);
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
