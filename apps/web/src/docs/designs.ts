import { localDocs } from "@/lib/local-docs";

export type Shot = { blob: Blob; url: string; w: number; h: number };

const shots = new Map<string, { at: number; shot: Promise<Shot | null> }>();
// long side in pixels: sharp across a wide column on a dense screen
const SIZE = 1600;

async function draw(id: string): Promise<Shot | null> {
  const meta = localDocs.get(id);
  if (!meta) return null;
  const [{ openDoc }, { drawThumbnail }, { images }] = await Promise.all([
    import("@/editor/doc"),
    import("@/editor/thumbnail"),
    import("@/lib/images"),
  ]);
  const { engine, pageId, close } = await openDoc(id, meta);
  try {
    await images.ready(engine);
    const canvas = document.createElement("canvas");
    if (!drawThumbnail(engine, pageId, canvas, SIZE)) return null;
    const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, "image/png"));
    return blob && { blob, url: URL.createObjectURL(blob), w: canvas.width, h: canvas.height };
  } finally {
    close();
  }
}

// the first page of a design as it is now, drawn once for each time it was changed
export function designShot(id: string) {
  const at = localDocs.get(id)?.updatedAt ?? 0;
  const known = shots.get(id);
  if (known?.at === at) return known.shot;
  const shot = draw(id).catch(() => null);
  shots.set(id, { at, shot });
  // pictures on the page move to the new one first
  void known?.shot.then((old) => old && setTimeout(() => URL.revokeObjectURL(old.url), 10_000));
  return shot;
}

export const designs = () => localDocs.list().filter((d) => !d.kind);
