import { Photo, paint } from "@arture/photo";
import type { Doc } from "yjs";
import { copyPieces } from "./pieces";

// a copied photo gets painted pieces of its own, so that deleting one leaves the other whole
export async function ownPieces(doc: Doc, id: string) {
  const photo = new Photo(doc);
  const names = await copyPieces(photo.used(), id);
  const own = (pieces: ReadonlyMap<string, string>) =>
    new Map([...pieces].map(([at, name]) => [at, names.get(name)!] as const));
  photo.edit(() => {
    for (const { id } of photo.layers) {
      paint(photo, id, "pixels", own(photo.pixels(id)));
      const mask = photo.mask(id);
      if (mask) paint(photo, id, "mask", own(mask.pieces));
    }
    photo.chosen = null;
  });
  photo.history.destroy();
}
