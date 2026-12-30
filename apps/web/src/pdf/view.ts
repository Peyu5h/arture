import type { Viewport } from "@/editor/viewport";

const SIDE = 32;
const LARGEST = 1.75;

// the zoom a page was last fitted at. while it is still that one, the page follows the room it has
const fitted = new WeakMap<Viewport, number>();

export function keepWidth(vp: Viewport) {
  if (fitted.get(vp) !== vp.view.zoom) return;
  const { y } = vp.view;
  fitWidth(vp);
  vp.view.y = y;
}

// the page as wide as the screen has room for, from its top
export function fitWidth(vp: Viewport) {
  const page = vp.engine.store.get(vp.pageId);
  const { clientWidth: w } = vp.canvas;
  if (!page || !w) return;
  const zoom = Math.max(0.1, Math.min(LARGEST, (w - 2 * SIDE) / page.w));
  vp.fitted = false;
  fitted.set(vp, zoom);
  Object.assign(vp.view, { zoom, x: page.w / 2 - w / 2 / zoom, y: -SIDE / zoom });
  vp.emit({ zoom });
}

// opens a page from its top, at the zoom there is
export function showPage(vp: Viewport, id: string) {
  if (!vp.engine.store.has(id)) return;
  vp.setPage(id);
  vp.fitted = false;
  vp.view.y = -SIDE / vp.view.zoom;
  vp.clamp();
  vp.invalidate();
}
