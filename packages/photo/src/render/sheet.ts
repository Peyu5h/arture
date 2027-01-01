import { type Box, boundsOf } from "../model/place";
import { type Pieces, TILE } from "../model/schema";
import { drop, type Format, type Gl, levelsOf, onto, Pass, type Target, target } from "./gl";
import { COPY } from "./shaders";

export const keyOf = (x: number, y: number) => `${x},${y}`;
export const spotOf = (key: string) => key.split(",").map(Number) as [number, number];

// the px that hold all of these pieces
export function reach(keys: Iterable<string>, from: Box | null = null): Box | null {
  let [x0, y0, x1, y1] = from
    ? [from.x, from.y, from.x + from.w, from.y + from.h]
    : [Number.POSITIVE_INFINITY, Number.POSITIVE_INFINITY, -Infinity, -Infinity];
  for (const k of keys) {
    const [x, y] = spotOf(k);
    x0 = Math.min(x0, x * TILE);
    y0 = Math.min(y0, y * TILE);
    x1 = Math.max(x1, (x + 1) * TILE);
    y1 = Math.max(y1, (y + 1) * TILE);
  }
  return x1 > x0 ? { x: x0, y: y0, w: x1 - x0, h: y1 - y0 } : null;
}

type Bytes = Uint8Array | null | undefined;
export type Origin = { image: ImageBitmap | OffscreenCanvas; w: number; h: number };

// the px of one layer or mask on the graphics card: what it began as, with painted pieces over it
export class Sheet {
  target: Target | null = null;
  // which px of the layer the texture holds
  box: Box = { x: 0, y: 0, w: 1, h: 1 };
  private shown = new Map<string, string>();
  private origin: Origin | null = null;
  // smaller copies that are out of date: of everything, or of a part
  private stale: boolean | Box = false;
  // while something is being painted on it the document does not know of yet
  held = false;
  private copy: Pass;
  constructor(
    private gl: Gl,
    readonly as: Format,
    // what is there where nothing was painted, for a mask
    readonly base: 0 | 1 = 0,
  ) {
    this.copy = new Pass(gl, COPY);
  }

  // true once everything is there; what is still on its way is asked for by `read`
  show(origin: Origin | null, pieces: Pieces, read: (id: string) => Bytes): boolean {
    if (this.held) return true;
    const own = origin ? { x: 0, y: 0, w: origin.w, h: origin.h } : null;
    const box = reach(pieces.keys(), own);
    if (origin !== this.origin) {
      this.origin = origin;
      this.shown.clear();
      drop(this.gl, this.target);
      this.target = null;
    }
    if (!box) {
      drop(this.gl, this.target);
      this.target = null;
      this.shown.clear();
      return true;
    }
    this.hold(box);
    for (const k of [...this.shown.keys()])
      if (!pieces.has(k)) {
        this.restore(k);
        this.shown.delete(k);
      }
    let all = true;
    for (const [k, id] of pieces) {
      if (this.shown.get(k) === id) continue;
      const bytes = read(id);
      if (bytes === undefined) all = false;
      else {
        if (bytes) this.put(k, bytes);
        this.shown.set(k, id);
      }
    }
    return all;
  }

  // makes room for more px, keeping what is there
  hold(box: Box) {
    const { gl, target: was, box: old } = this;
    const more = was
      ? {
          x: Math.min(old.x, box.x),
          y: Math.min(old.y, box.y),
          w: Math.max(old.x + old.w, box.x + box.w) - Math.min(old.x, box.x),
          h: Math.max(old.y + old.h, box.y + box.h) - Math.min(old.y, box.y),
        }
      : box;
    if (was && more.w === old.w && more.h === old.h) return;
    const { w, h } = more;
    const next = target(gl, w, h, this.as, levelsOf(w, h));
    onto(gl, next);
    gl.clearColor(this.base, this.base, this.base, this.as === "one" ? 1 : 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    this.box = more;
    if (was) {
      gl.viewport(old.x - more.x, old.y - more.y, old.w, old.h);
      this.still(was);
      this.copy.run({ pic: was.tex });
      this.sharp(was);
      drop(gl, was);
    } else if (this.origin) {
      gl.bindTexture(gl.TEXTURE_2D, next.tex);
      const { image } = this.origin;
      // a canvas comes in as it is kept everywhere here, with its colours already thinned out
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
      gl.texSubImage2D(gl.TEXTURE_2D, 0, -more.x, -more.y, gl.RGBA, gl.UNSIGNED_BYTE, image);
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    }
    this.target = next;
    this.stale = true;
  }
  // its own px and not a smaller copy, which may be out of date
  private still({ tex }: Target) {
    this.gl.bindTexture(this.gl.TEXTURE_2D, tex);
    this.gl.texParameteri(this.gl.TEXTURE_2D, this.gl.TEXTURE_MIN_FILTER, this.gl.NEAREST);
  }
  private sharp({ tex }: Target) {
    const { gl } = this;
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  }

  private put(key: string, bytes: Uint8Array) {
    const { gl, box } = this;
    const [x, y] = spotOf(key);
    gl.bindTexture(gl.TEXTURE_2D, this.target!.tex);
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
    const [left, top] = [x * TILE - box.x, y * TILE - box.y];
    const as = this.as === "one" ? gl.RED : gl.RGBA;
    gl.texSubImage2D(gl.TEXTURE_2D, 0, left, top, TILE, TILE, as, gl.UNSIGNED_BYTE, bytes);
    this.stale = true;
  }
  // back to what the layer began as
  private restore(key: string) {
    if (this.as === "one") return this.put(key, new Uint8Array(TILE * TILE).fill(this.base * 255));
    const [x, y] = spotOf(key);
    this.put(key, new Uint8Array(TILE * TILE * 4));
    const { origin, gl, box } = this;
    if (!origin) return;
    const piece = new OffscreenCanvas(TILE, TILE);
    piece.getContext("2d")!.drawImage(origin.image, -x * TILE, -y * TILE);
    // only what lies on it: past its edge there was nothing
    const bitmap = piece.transferToImageBitmap();
    gl.bindTexture(gl.TEXTURE_2D, this.target!.tex);
    const [left, top] = [x * TILE - box.x, y * TILE - box.y];
    gl.texSubImage2D(gl.TEXTURE_2D, 0, left, top, gl.RGBA, gl.UNSIGNED_BYTE, bitmap);
    bitmap.close();
  }

  // something was painted straight onto it, which has these names from now on
  painted(pieces?: ReadonlyMap<string, string | null>) {
    this.stale = true;
    for (const [k, id] of pieces ?? [])
      if (id) this.shown.set(k, id);
      else this.shown.delete(k);
  }
  // the same while a stroke is still going: only the copies of this part, in px of the texture
  touched(b: Box) {
    const was = this.stale;
    if (was === true) return;
    const corners = [b, { x: b.x + b.w, y: b.y + b.h }];
    this.stale = was ? boundsOf([was, { x: was.x + was.w, y: was.y + was.h }, ...corners]) : b;
  }
  // a large photo is too much to shrink again on every move of a brush
  private shrink(t: Target, part: Box) {
    const { gl } = this;
    const [from, to] = [gl.createFramebuffer(), gl.createFramebuffer()];
    const level = (at: number, fbo: WebGLFramebuffer, n: number) => {
      gl.bindFramebuffer(at, fbo);
      gl.framebufferTexture2D(at, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t.tex, n);
      return [Math.max(1, t.w >> n), Math.max(1, t.h >> n)] as const;
    };
    let [x0, y0, x1, y1] = [part.x, part.y, part.x + part.w, part.y + part.h];
    for (let n = 1; n < levelsOf(t.w, t.h); n++) {
      const [pw, ph] = level(gl.READ_FRAMEBUFFER, from, n - 1);
      const [w, h] = level(gl.DRAW_FRAMEBUFFER, to, n);
      [x0, y0] = [Math.min(x0 >> 1, w - 1), Math.min(y0 >> 1, h - 1)];
      [x1, y1] = [Math.min(w, (x1 + 1) >> 1), Math.min(h, (y1 + 1) >> 1)];
      const [r, b] = [Math.min(pw, x1 * 2), Math.min(ph, y1 * 2)];
      gl.blitFramebuffer(x0 * 2, y0 * 2, r, b, x0, y0, x1, y1, gl.COLOR_BUFFER_BIT, gl.LINEAR);
    }
    gl.deleteFramebuffer(from);
    gl.deleteFramebuffer(to);
  }
  // with smaller copies that are up to date
  get tex(): WebGLTexture | null {
    const { gl, target: t } = this;
    if (!t) return null;
    if (this.stale === true) {
      gl.bindTexture(gl.TEXTURE_2D, t.tex);
      gl.generateMipmap(gl.TEXTURE_2D);
    } else if (this.stale) this.shrink(t, this.stale);
    this.stale = false;
    return t.tex;
  }

  close() {
    drop(this.gl, this.target);
    this.target = null;
    this.shown.clear();
    this.copy.forget();
  }
}
