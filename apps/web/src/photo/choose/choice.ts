import { extent, type Photo, type Raster } from "@arture/photo";
import type { PieceStore } from "../pieces";

// what can be painted on. the document only names it, so that a step back brings it back; its
// bytes are kept with the painted pieces
export class Choice {
  // null is everything
  now: Raster | null = null;
  // what was chosen before that, to go back to it
  private had: Raster | null = null;
  // the name of the raster that is at hand
  private known: string | null = null;
  constructor(
    private readonly photo: Photo,
    private readonly pieces: PieceStore,
  ) {}

  set(raster: Raster | null, as?: string) {
    if (raster && !extent(raster)) raster = null;
    if (!raster && !this.now) return;
    if (this.now) this.had = this.now;
    const { photo } = this;
    this.now = raster;
    const id = raster && this.pieces.put(raster.data as Uint8Array<ArrayBuffer>);
    this.known = id;
    photo.edit(() => {
      photo.chosen = raster && id ? { id, w: raster.w, h: raster.h } : null;
    }, as);
  }
  get before() {
    return !!this.had;
  }
  again() {
    if (this.had) this.set(this.had);
  }
  // as the document has it now
  read() {
    const c = this.photo.chosen;
    if ((c?.id ?? null) === this.known) return;
    const data = c && this.pieces.get(c.id);
    // on its way, and this is read again once it is there
    if (data === undefined) return;
    this.known = c?.id ?? null;
    this.now = c && data ? { w: c.w, h: c.h, data } : null;
  }
}
