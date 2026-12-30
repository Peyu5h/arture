import { add, type NewLayer, type Painted } from "@arture/photo";
import type { ReadLayer } from "@arture/photo/psd";
import { localDocs } from "@/lib/local-docs";
import type { Session } from "../session";
import { runPsd } from "./run";

type Tiles = ReadLayer["pixels"];

// the layers of a photoshop file; answers with what could not be brought along
export async function openPsd(s: Session, file: File): Promise<string[]> {
  const kept = (tiles: Tiles) => new Map(tiles.map(([at, px]) => [at, s.pieces.put(px)]));
  const layers: [NewLayer, Painted][] = [];
  const bytes = await file.arrayBuffer();
  const end = await runPsd({ kind: "open", bytes }, [bytes], {
    onLayer({ layer, pixels, mask }) {
      const painted: Painted = { pixels: kept(pixels) };
      if (mask) painted.mask = { base: mask.base, pieces: kept(mask.pieces) };
      layers.push([layer, painted]);
    },
  });
  if (end.kind !== "opened") return [];
  await s.pieces.settled();
  const { photo } = s;
  const first = photo.empty;
  photo.edit(() => {
    if (first) photo.size = { w: end.w, h: end.h };
    for (const [layer, painted] of layers) s.active = add(photo, layer, undefined, painted);
  });
  if (first) {
    photo.history.clear();
    localDocs.name(s.id, file.name.replace(/\.\w+$/, ""));
    s.camera.fit(photo.size);
  }
  s.changed();
  return end.lost;
}
