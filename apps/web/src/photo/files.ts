import { SIDE } from "@arture/photo";
import type { Origin } from "@arture/photo/render";
import { blobs, LOCAL_PREFIX, localRef } from "@/lib/blobs";
import { storeFile } from "@/lib/store-file";

// the pictures layers are made of, decoded; undefined while one is on its way, null when lost
export class Pictures {
  private live = new Map<string, Origin | null>();
  private asked = new Set<string>();
  constructor(private arrived: () => void) {}

  get = (asset: string): Origin | null | undefined => {
    const hit = this.live.get(asset);
    if (hit !== undefined || this.asked.has(asset)) return hit;
    this.asked.add(asset);
    void decode(asset)
      .catch(() => null)
      .then((o) => {
        this.live.set(asset, o);
        this.arrived();
      });
    return undefined;
  };
  // those no layer uses, not even one a step back would bring
  close() {
    for (const o of this.live.values()) if (o?.image instanceof ImageBitmap) o.image.close();
    this.live.clear();
  }
}

async function decode(asset: string): Promise<Origin | null> {
  const blob = asset.startsWith(LOCAL_PREFIX)
    ? (await blobs.get(asset.slice(LOCAL_PREFIX.length)))?.blob
    : await (await fetch(asset)).blob();
  if (!blob) return null;
  const whole = await createImageBitmap(blob, { premultiplyAlpha: "premultiply" });
  const { w, h } = fitted(whole.width, whole.height);
  if (w === whole.width) return { image: whole, w, h };
  const image = await createImageBitmap(whole, {
    ...{ resizeWidth: w, resizeHeight: h, resizeQuality: "high" },
    premultiplyAlpha: "premultiply",
  });
  whole.close();
  return { image, w, h };
}

// no larger than can be worked on
export function fitted(w: number, h: number) {
  const k = Math.min(1, SIDE / Math.max(w, h));
  return { w: Math.max(1, Math.round(w * k)), h: Math.max(1, Math.round(h * k)) };
}

// a file somebody picked, kept on this device; a sentence when it cannot be used
export async function keepPicture(file: File) {
  const kept = await storeFile(file);
  if (typeof kept === "string") return kept;
  const name = kept.name.replace(/\.\w+$/, "").slice(0, 80) || "Picture";
  return { asset: localRef(kept.sha), name, ...fitted(kept.width, kept.height) };
}
