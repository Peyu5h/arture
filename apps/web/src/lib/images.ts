import { blobs, LOCAL_PREFIX } from "./blobs";

// decoded images for the canvas, keyed by asset ref; listeners redraw when one arrives
const cache = new Map<string, HTMLImageElement | null>();
const listeners = new Set<() => void>();

function load(ref: string, src: string) {
  const img = new Image();
  img.crossOrigin = "anonymous";
  img.decoding = "async";
  img.onload = () => {
    cache.set(ref, img);
    for (const l of listeners) l();
  };
  img.src = src;
}

export const images = {
  get(ref: string): CanvasImageSource | undefined {
    const hit = cache.get(ref);
    if (hit !== undefined) return hit ?? undefined;
    cache.set(ref, null);
    if (!ref.startsWith(LOCAL_PREFIX)) load(ref, ref);
    else
      void blobs.get(ref.slice(LOCAL_PREFIX.length)).then((f) => {
        // only this browser has the file until its upload finishes and the ref is swapped
        const src = f ? URL.createObjectURL(f.blob) : undefined;
        if (src) load(ref, src);
      });
    return undefined;
  },
  // reuse the decoded local image under its cloud url, so swapping refs never flashes
  alias(from: string, to: string) {
    const img = cache.get(from);
    if (img && !cache.get(to)) cache.set(to, img);
  },
  onLoad(l: () => void) {
    listeners.add(l);
    return () => listeners.delete(l);
  },
};
