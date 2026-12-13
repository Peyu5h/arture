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
