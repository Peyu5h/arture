import type { Photo } from "../model/photo";
import type { Layer, LayerOf } from "../model/schema";
import type { Gl } from "./gl";
import { type Origin, Sheet } from "./sheet";
import { picture } from "./words";

// where to find what the layers are made of. undefined while it is on its way; whoever answers
// so asks for another drawing once it is there
export type Source = {
  picture: (asset: string) => Origin | null | undefined;
  piece: (id: string) => Uint8Array | null | undefined;
};

// the px of all layers and masks, each on a sheet of its own
export class Sheets {
  private pixels = new Map<string, Sheet>();
  private masks = new Map<string, Sheet>();
  private words = new Map<string, { made: string; room: number; origin: Origin }>();
  // false once something was missing, until it is set again
  complete = true;
  constructor(
    private gl: Gl,
    private photo: Photo,
    private source: Source,
  ) {}

  // `scale` is how large words are seen
  of(l: Layer, scale = 1): Sheet | null {
    if (l.type === "fill" || l.type === "adjust") return null;
    let s = this.pixels.get(l.id);
    if (!s) {
      s = new Sheet(this.gl, "rgba");
      this.pixels.set(l.id, s);
    }
    const origin =
      l.type === "node"
        ? this.wordsOf(l, scale)
        : l.type === "picture"
          ? this.source.picture(l.asset)
          : null;
    if (origin === undefined) this.complete = false;
    else if (!s.show(origin, this.photo.pixels(l.id), this.source.piece)) this.complete = false;
    return s;
  }
  // with what was painted on it so far
  mask(id: string): Sheet | null {
    const mask = this.photo.mask(id);
    if (!mask) return null;
    const s = this.maskSheet(id, mask.base);
    if (!s.show(null, mask.pieces, this.source.piece)) this.complete = false;
    return s;
  }
  maskSheet(id: string, base: 0 | 1): Sheet {
    let s = this.masks.get(id);
    if (s && s.base !== base) {
      s.close();
      s = undefined;
    }
    s ??= new Sheet(this.gl, "one", base);
    this.masks.set(id, s);
    return s;
  }

  private wordsOf(l: LayerOf<"node">, scale: number): Origin {
    // in steps, so that zooming does not draw them anew each time
    const k = 2 ** Math.ceil(Math.log2(Math.max(0.05, scale)));
    const made = `${k} ${l.size} ${JSON.stringify(l.node)}`;
    const had = this.words.get(l.id);
    if (had?.made === made) return had.origin;
    const { image, room } = picture(l, k);
    const origin = { image, w: image.width, h: image.height };
    this.words.set(l.id, { made, room, origin });
    return origin;
  }
  // how many px of the layer lie round its words
  roomOf(id: string) {
    return this.words.get(id)?.room ?? 0;
  }
  // fonts that came later change how words look
  redrawWords() {
    this.words.clear();
  }

  // layers that are gone need no room any more
  forget() {
    for (const all of [this.pixels, this.masks])
      for (const [id, s] of all)
        if (!this.photo.layer(id)) {
          s.close();
          all.delete(id);
        }
    for (const id of this.words.keys()) if (!this.photo.layer(id)) this.words.delete(id);
  }
  close() {
    for (const s of [...this.pixels.values(), ...this.masks.values()]) s.close();
  }
}
