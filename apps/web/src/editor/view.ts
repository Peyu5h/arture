export type View = { x: number; y: number; zoom: number; dpr: number };

const MIN_ZOOM = 0.05;
const MAX_ZOOM = 32;

// zoom about a screen point, keeping the world point under it in place
export function zoomAt(v: View, zoom: number, cx: number, cy: number) {
  const z = Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, zoom));
  const wx = v.x + cx / v.zoom;
  const wy = v.y + cy / v.zoom;
  Object.assign(v, { zoom: z, x: wx - cx / z, y: wy - cy / z });
  return z;
}

// centres a w by h page in a cw by ch screen with a 48px margin, never above 100%
export function fitView(v: View, w: number, h: number, cw: number, ch: number) {
  const z = Math.min((cw - 96) / w, (ch - 96) / h, 1);
  Object.assign(v, { zoom: z, x: w / 2 - cw / 2 / z, y: h / 2 - ch / 2 / z });
  return z;
}

// one axis: a page smaller than the screen stays fully in view, a larger one cannot leave a gap
function clampAxis(origin: number, size: number, zoom: number, span: number, m: number) {
  const s = size * zoom;
  const a = s + 2 * m <= span ? m : span - s - m;
  const b = s + 2 * m <= span ? span - s - m : m;
  const start = Math.min(Math.max(-origin * zoom, Math.min(a, b)), Math.max(a, b));
  return -start / zoom;
}

// keeps the page (or the stack of pages) where you can see it, whatever panning or zooming asked
export function clampView(
  v: View,
  b: { x: number; y: number; w: number; h: number },
  cw: number,
  ch: number,
  m = 48,
) {
  v.x = clampAxis(v.x - b.x, b.w, v.zoom, cw, m) + b.x;
  v.y = clampAxis(v.y - b.y, b.h, v.zoom, ch, m) + b.y;
}

// sizes the backing store to the element; an unfitted view keeps its centre in place
export function sizeCanvas(c: HTMLCanvasElement, v: View, fitted: boolean) {
  const dpr = window.devicePixelRatio || 1;
  const { clientWidth: w, clientHeight: h } = c;
  if (!fitted) {
    v.x += (c.width / v.dpr - w) / 2 / v.zoom;
    v.y += (c.height / v.dpr - h) / 2 / v.zoom;
  }
  c.width = Math.round(w * dpr);
  c.height = Math.round(h * dpr);
  v.dpr = dpr;
}

// a plain wheel pans; with ctrl or cmd (and trackpad pinch) it asks for a zoom instead
export function wheelPan(v: View, e: WheelEvent) {
  if (e.ctrlKey || e.metaKey) return v.zoom * Math.exp(-e.deltaY * 0.01);
  v.x += e.deltaX / v.zoom;
  v.y += e.deltaY / v.zoom;
  return null;
}
