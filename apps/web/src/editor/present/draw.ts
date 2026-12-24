import { type Engine, renderPage } from "@arture/engine";
import { images } from "@/lib/images";

// draws a slide on the screen's own pixels, as large as fits in a w by h css box, centred there
export function drawSlide(
  engine: Engine,
  id: string,
  canvas: HTMLCanvasElement,
  w: number,
  h: number,
) {
  const page = engine.store.get(id);
  const ctx = canvas.getContext("2d");
  if (!page || !ctx) return;
  const dpr = canvas.ownerDocument.defaultView?.devicePixelRatio ?? 1;
  const [W, H] = [Math.round(w * dpr), Math.round(h * dpr)];
  const zoom = Math.min(W / page.w, H / page.h);
  // a part of a pixel at the edge would show as a faint line
  canvas.width = Math.max(1, Math.floor(page.w * zoom + 1e-6));
  canvas.height = Math.max(1, Math.floor(page.h * zoom + 1e-6));
  Object.assign(canvas.style, {
    position: "absolute",
    width: `${canvas.width / dpr}px`,
    height: `${canvas.height / dpr}px`,
    left: `${Math.floor((W - canvas.width) / 2) / dpr}px`,
    top: `${Math.floor((H - canvas.height) / 2) / dpr}px`,
  });
  ctx.imageSmoothingQuality = "high";
  renderPage(ctx, engine.store, id, { x: 0, y: 0, zoom, dpr: 1 }, undefined, images.get);
}

// true when a change to these layers can be seen on the slide
export function touches(engine: Engine, id: string, changed: ReadonlySet<string>) {
  const { store } = engine;
  return [...changed].some((c) => c === id || !store.has(c) || store.absolute(c).page?.id === id);
}
