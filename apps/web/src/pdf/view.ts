import type { Viewport } from "@/editor/viewport";

// px beside a page, less where there is little room
const sideOf = (width: number) => Math.min(32, width * 0.04);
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
  const side = sideOf(w);
  const zoom = Math.max(0.1, Math.min(LARGEST, (w - 2 * side) / page.w));
  vp.fitted = false;
  fitted.set(vp, zoom);
  Object.assign(vp.view, { zoom, x: page.w / 2 - w / 2 / zoom, y: -side / zoom });
  vp.emit({ zoom });
}

// opens a page from its top, at the zoom there is
export function showPage(vp: Viewport, id: string) {
  if (!vp.engine.store.has(id)) return;
  vp.setPage(id);
  vp.fitted = false;
  vp.view.y = -sideOf(vp.canvas.clientWidth) / vp.view.zoom;
  vp.clamp();
  vp.invalidate();
}
