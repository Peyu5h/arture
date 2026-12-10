// decoded images for the canvas, keyed by asset url; listeners redraw when one arrives
const cache = new Map<string, HTMLImageElement | null>();
const listeners = new Set<() => void>();

export const images = {
  get(url: string): CanvasImageSource | undefined {
    const hit = cache.get(url);
    if (hit !== undefined) return hit ?? undefined;
    cache.set(url, null);
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.decoding = "async";
    img.onload = () => {
      cache.set(url, img);
      for (const l of listeners) l();
    };
    img.src = url;
    return undefined;
  },
  onLoad(l: () => void) {
    listeners.add(l);
    return () => listeners.delete(l);
  },
};
