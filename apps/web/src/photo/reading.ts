import type { Develop } from "@arture/photo";
import type { Renderer, Trial } from "@arture/photo/render";
import type { Session } from "./session";

type Size = { w: number; h: number };

function view({ photo }: Session, side: number, cover?: Size) {
  const { w, h } = photo.size;
  const zoom = cover ? Math.max(cover.w / w, cover.h / h) : side / Math.max(w, h);
  const size = cover ?? { w: Math.ceil(w * zoom), h: Math.ceil(h * zoom) };
  return { x: (w - size.w / zoom) / 2, y: (h - size.h / zoom) / 2, zoom, ...size };
}

// the whole picture, small, for counting and for samples
export function whole(s: Session, side: number, cover?: Size): ImageData | null {
  if (!s.renderer || s.photo.empty) return null;
  const v = view(s, side, cover);
  return new ImageData(s.renderer.read(v), v.w, v.h);
}

// reads something as if the layers were like this
export function trial<T>({ renderer }: Session, as: Trial, fn: (r: Renderer) => T): T | null {
  if (!renderer) return null;
  const { trial } = renderer;
  renderer.trial = as;
  try {
    return fn(renderer);
  } finally {
    renderer.trial = trial;
  }
}
const developed = <T>(s: Session, develop: Develop, fn: (r: Renderer) => T) =>
  trial(s, new Map([[s.active ?? "", { develop }]]), fn);

// what goes into the curves and levels of the active layer
export function input(s: Session, side: number): Uint8ClampedArray | null {
  const { active, layer } = s;
  if (!active || !layer) return null;
  const develop = { ...layer.develop, curves: undefined, levels: undefined };
  return developed(s, develop, (r) => r.alone(view(s, side), active));
}

// the picture as if the active layer had these settings
export const sample = (s: Session, develop: Develop, size: Size): ImageData | null =>
  developed(s, { ...s.layer?.develop, ...develop }, () => whole(s, 0, size));

// once everything the picture is made of is there
export function whenReady(s: Session, fn: () => void) {
  let done = false;
  const look = () => {
    if (done || !s.renderer?.complete || s.photo.empty) return;
    done = true;
    off();
    fn();
  };
  const off = s.onDraw(() => requestAnimationFrame(look));
  look();
  return off;
}
