import type { Engine } from "@arture/engine";
import { blobs, LOCAL_PREFIX } from "./blobs";

// decoded images for the canvas, keyed by asset ref; listeners redraw when one arrives
const cache = new Map<string, HTMLImageElement | null>();
const settled = new Map<string, Promise<void>>();
const listeners = new Set<() => void>();

// a picture that fails on a weak connection gets two more tries
function load(ref: string, src: string, tries = 3) {
  return new Promise<void>((resolve) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.decoding = "async";
    img.onload = () => {
      cache.set(ref, img);
      for (const l of listeners) l();
      resolve();
    };
    img.onerror = () => {
      if (tries < 2) return resolve();
      setTimeout(() => void load(ref, src, tries - 1).then(resolve), 2400 / tries);
    };
    img.src = src;
  });
}

// where pictures come from that are neither on the web nor among the uploads, by how their ref begins
const stores = new Map<string, (name: string) => Promise<Blob | undefined>>();

async function source(ref: string) {
  for (const [prefix, get] of stores)
    if (ref.startsWith(prefix)) {
      const blob = await get(ref.slice(prefix.length));
      return blob && URL.createObjectURL(blob);
    }
  if (!ref.startsWith(LOCAL_PREFIX)) return ref;
  // only this browser has the file until its upload finishes and the ref is swapped
  const f = await blobs.get(ref.slice(LOCAL_PREFIX.length));
  return f ? URL.createObjectURL(f.blob) : undefined;
}

export const images = {
  get(ref: string): CanvasImageSource | undefined {
    const hit = cache.get(ref);
    if (hit !== undefined) return hit ?? undefined;
    cache.set(ref, null);
    settled.set(
      ref,
      source(ref).then(
        (src) => (src ? load(ref, src) : undefined),
        () => undefined,
      ),
    );
    return undefined;
  },
  // the same, once it has loaded; undefined when it could not be
  async load(ref: string) {
    images.get(ref);
    await settled.get(ref);
    return images.get(ref);
  },
  // resolves once every image in the design has loaded or failed, for exports
  async ready(engine: Engine) {
    const refs = [...engine.store.all()].flatMap((n) => (n.type === "image" ? [n.asset] : []));
    for (const r of refs) images.get(r);
    await Promise.all(refs.map((r) => settled.get(r)));
  },
  // reuse the decoded local image under its cloud url, so swapping refs never flashes
  alias(from: string, to: string) {
    const img = cache.get(from);
    if (img && !cache.get(to)) cache.set(to, img);
  },
  from(prefix: string, get: (name: string) => Promise<Blob | undefined>) {
    stores.set(prefix, get);
    return () => stores.delete(prefix);
  },
  onLoad(l: () => void) {
    listeners.add(l);
    return () => listeners.delete(l);
  },
};
