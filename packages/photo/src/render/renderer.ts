import { settled } from "../model/looks";
import type { Photo } from "../model/photo";
import { type Box, inverse, type Matrix, matrixOf, times } from "../model/place";
import { BLENDS, type Layer, type LayerOf } from "../model/schema";
import type { Raster } from "../select/raster";
import { Developer, reachOf } from "./developer";
import { type Format, type Gl, mat3, onto, Pass, Pool, type Target, texture } from "./gl";
import { type Brushes, brushes } from "./painter";
import { BLEND, FILL, PLACE, SHOW } from "./shaders";
import { type Origin, Sheet } from "./sheet";
import { runOf } from "./values";
import { picture } from "./words";

// where to find what the layers are made of. undefined while it is on its way; whoever answers
// so asks for another drawing once it is there
export type Source = {
  picture: (asset: string) => Origin | null | undefined;
  piece: (id: string) => Uint8Array | null | undefined;
};
// a window onto the picture: its corner in px of the picture, and how many px of the window one is
export type View = { x: number; y: number; zoom: number; w: number; h: number };
export type Shown = {
  view: View;
  paper: readonly number[];
  squares: readonly number[];
  // px of the screen to one of the page
  unit: number;
  // what is kept of the picture while it is cropped; the rest is seen faintly
  frame?: Box | undefined;
  // the edge of what is chosen, which moves with the time
  ants?: { chosen: Raster; time: number } | null;
};
// settings that are being tried out and are written nowhere yet
export type Trial = ReadonlyMap<string, Partial<Layer>>;

const NONE: Trial = new Map();
const NOWHERE = [-1e9, -1e9, 1, 1];

// draws a picture from its layers, for the screen and for files alike
export class Renderer {
  readonly gl: Gl;
  readonly format: Format;
  readonly pixels = new Map<string, Sheet>();
  readonly masks = new Map<string, Sheet>();
  trial: Trial = NONE;
  // layers under this one only, or everything
  private words = new Map<string, { made: string; room: number; origin: Origin }>();
  private runs = new Map<string, { of: unknown; tex: WebGLTexture }>();
  private pool: Pool;
  // what was shown last
  private last: Target | null = null;
  private ants: { of: Raster; tex: WebGLTexture } | null = null;
  private developer: Developer;
  private place: Pass;
  private fill: Pass;
  private blend: Pass;
  private screen: Pass;
  readonly blank: WebGLTexture;
  readonly brushes: Brushes;
  // false when something was still missing the last time
  complete = false;

  constructor(
    readonly canvas: OffscreenCanvas | HTMLCanvasElement,
    readonly photo: Photo,
    private source: Source,
  ) {
    const gl = canvas.getContext("webgl2", {
      alpha: false,
      antialias: false,
      premultipliedAlpha: true,
    }) as Gl | null;
    if (!gl) throw new Error("This browser cannot use the graphics card, which photos need.");
    this.gl = gl;
    // finer steps between the passes where the card can draw them
    this.format = gl.getExtension("EXT_color_buffer_float") ? "half" : "rgba";
    this.pool = new Pool(gl, this.format);
    this.developer = new Developer(gl, this.pool);
    this.place = new Pass(gl, PLACE);
    this.fill = new Pass(gl, FILL);
    this.blend = new Pass(gl, BLEND);
    this.screen = new Pass(gl, SHOW);
    this.blank = texture(gl, 1, 1, "rgba");
    this.brushes = brushes(gl);
    gl.bindVertexArray(gl.createVertexArray());
    gl.disable(gl.BLEND);
  }

  // the layers from the bottom up to `last`, on a target the caller gives back with `done`
  draw(view: View, last?: string): Target {
    const { gl, pool, photo } = this;
    this.complete = true;
    this.forget();
    let under = pool.take(view.w, view.h);
    onto(gl, under, true);
    let base: Target | null = null;
    const layers = photo.layers.map((l) => ({ ...l, ...this.trial.get(l.id) }) as Layer);
    for (const [i, l] of layers.entries()) {
      const clipped = l.clip && i > 0;
      if (!clipped) {
        pool.give(base);
        base = null;
      }
      // what is clipped to a hidden layer is hidden with it
      const hidden = !l.visible || !l.opacity || (clipped && !base);
      if (!hidden) {
        const over = l.type === "adjust";
        const top = this.top(l, view, under);
        if (top) {
          const next = pool.take(view.w, view.h);
          this.mix({ l, view, under, top, clip: clipped ? base : null, over, into: next });
          if (!clipped && layers[i + 1]?.clip) base = this.shape(l, view, top);
          pool.give(top);
          pool.give(under);
          under = next;
        }
      }
      if (l.id === last) break;
    }
    pool.give(base);
    return under;
  }
  done(t: Target) {
    this.pool.give(t);
  }

  // one layer by itself, in its place and with its settings
  private top(l: Layer, view: View, under: Target): Target | null {
    const { gl, pool, photo } = this;
    const d = settled(l.develop);
    if (l.type === "adjust") return this.developer.run(under, d, view, photo.size, false);
    const made = pool.take(view.w, view.h);
    const to = this.toLayer(l, view);
    if (l.type === "fill") {
      onto(gl, made);
      const line = typeof l.fill === "string" ? null : l.fill;
      const t = (((line?.angle ?? 90) - 90) * Math.PI) / 180;
      this.fill.run({
        ...{ run: this.run(l), to: mat3(to), view: [view.w, view.h], size: l.size },
        ...{ dir: line ? [Math.cos(t), Math.sin(t)] : [1, 0], round: line?.t === "radial" },
      });
      return this.developer.run(made, d, view, photo.size, true);
    }
    const scale = Math.hypot(to[0], to[1]);
    const sheet = this.sheetOf(l, 1 / scale);
    const tex = sheet?.tex;
    if (!sheet || !tex) {
      pool.give(made);
      return null;
    }
    onto(gl, made);
    const { x, y, w, h } = sheet.box;
    // words are drawn as large as they are seen and with room round them, so their px are not
    // those of the layer
    const room = this.words.get(l.id)?.room ?? 0;
    const k = l.type === "node" ? w / (l.size[0] + room * 2) : 1;
    this.place.run({
      ...{ pic: tex, to: mat3(times([k, 0, 0, k, room * k, room * k], to)), box: [x, y, w, h] },
      // close up every px is seen for what it is
      ...{ view: [view.w, view.h], crisp: l.type !== "node" && scale < 0.25 },
    });
    return this.developer.run(made, d, view, photo.size, true);
  }

  // from px of the window to px of a layer
  toLayer(l: Layer, view: View): Matrix {
    const k = 1 / view.zoom;
    return times(inverse(matrixOf(l, l.size)), [k, 0, 0, k, view.x, view.y]);
  }

  private mix(o: {
    l: Layer;
    view: View;
    under: Target;
    top: Target;
    clip: Target | null;
    over: boolean;
    into: Target;
  }) {
    const { l, view, under, top, clip, over, into } = o;
    const mask = this.maskOf(l);
    onto(this.gl, into);
    this.blend.run({
      ...{ under: under.tex, top: top.tex, clip: clip?.tex ?? this.blank, clipped: !!clip },
      ...{ mode: BLENDS.indexOf(l.blend), opacity: l.opacity, over, view: [view.w, view.h] },
      ...{ masked: !!mask, mask: mask?.tex ?? this.blank, maskFlip: !!l.maskFlip },
      ...{ maskBase: mask?.base ?? 1, maskBox: mask?.box ?? [0, 0, 1, 1] },
      ...{ toMask: mat3(this.toLayer(l, view)) },
    });
  }
  // what a layer covers, for those that are clipped to it
  private shape(l: Layer, view: View, top: Target): Target {
    const into = this.pool.take(view.w, view.h);
    const nothing = this.pool.take(view.w, view.h);
    onto(this.gl, nothing, true);
    const plain = { ...l, blend: "normal", opacity: 1 } as Layer;
    this.mix({ l: plain, view, under: nothing, top, clip: null, over: false, into });
    this.pool.give(nothing);
    return into;
  }

  sheetOf(l: Layer, scale = 1): Sheet | null {
    if (l.type === "fill" || l.type === "adjust") return null;
    let s = this.pixels.get(l.id);
    if (!s) {
      s = new Sheet(this.gl, "rgba");
      this.pixels.set(l.id, s);
    }
    const origin = l.type === "node" ? this.wordsOf(l, scale) : this.originOf(l);
    if (origin === undefined) this.complete = false;
    else if (!s.show(origin, this.photo.pixels(l.id), this.source.piece)) this.complete = false;
    return s;
  }
  private originOf(l: Layer) {
    return l.type === "picture" ? this.source.picture(l.asset) : null;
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
  // fonts that came later change how words look
  redrawWords() {
    this.words.clear();
  }

  maskOf(l: Layer) {
    const mask = l.maskOff ? null : this.photo.mask(l.id);
    if (!mask) return null;
    const s = this.maskSheet(l.id, mask.base);
    if (!s.show(null, mask.pieces, this.source.piece)) this.complete = false;
    const { x, y, w, h } = s.box;
    return { tex: s.tex, base: mask.base, box: s.target ? [x, y, w, h] : NOWHERE };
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

  // what a layer or its mask holds, small enough for a list; null while something is missing
  small(l: Layer, on: "pixels" | "mask", side: number): ImageData | null {
    const { gl, pool } = this;
    const mask = on === "mask" ? this.photo.mask(l.id) : null;
    const base = (mask?.base ?? 0) * 255;
    const { complete } = this;
    this.complete = true;
    const sheet = mask ? this.maskSheet(l.id, mask.base) : this.sheetOf(l);
    if (mask) this.complete = !!sheet?.show(null, mask.pieces, this.source.piece);
    const whole = this.complete;
    this.complete = complete;
    if (!sheet || !whole) return null;
    const k = Math.max(...l.size) / side;
    const [w, h] = l.size.map((v) => Math.max(1, Math.round(v / k))) as [number, number];
    const { x, y, w: bw, h: bh } = sheet.box;
    const made = pool.take(w, h);
    onto(gl, made, true);
    if (sheet.tex)
      this.place.run({
        ...{ pic: sheet.tex, to: mat3([k, 0, 0, k, 0, 0]), box: [x, y, bw, bh] },
        ...{ view: [w, h], crisp: false },
      });
    const px = plain(this.bytesOf(made));
    if (mask)
      for (let i = 0; i < px.length; i += 4) {
        const v = px[i + 3] ? px[i]! : base;
        px.set([v, v, v, 255], i);
      }
    return new ImageData(px, w, h);
  }

  private run(l: LayerOf<"fill">): WebGLTexture {
    const { gl } = this;
    const had = this.runs.get(l.id);
    if (had?.of === l.fill) return had.tex;
    const tex = had?.tex ?? texture(gl, 256, 1, "half");
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, 256, 1, gl.RGBA, gl.FLOAT, runOf(l.fill));
    this.runs.set(l.id, { of: l.fill, tex });
    return tex;
  }

  // layers that are gone need no room any more
  private forget() {
    for (const all of [this.pixels, this.masks])
      for (const [id, s] of all)
        if (!this.photo.layer(id)) {
          s.close();
          all.delete(id);
        }
    for (const [id, r] of this.runs)
      if (!this.photo.layer(id)) {
        this.gl.deleteTexture(r.tex);
        this.runs.delete(id);
      }
    for (const id of this.words.keys()) if (!this.photo.layer(id)) this.words.delete(id);
  }

  private chosenAs(chosen: Raster): WebGLTexture {
    if (this.ants?.of === chosen) return this.ants.tex;
    const { gl } = this;
    if (this.ants) gl.deleteTexture(this.ants.tex);
    const tex = texture(gl, chosen.w, chosen.h, "one");
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
    const { w, h, data } = chosen;
    gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, w, h, gl.RED, gl.UNSIGNED_BYTE, data);
    this.ants = { of: chosen, tex };
    return tex;
  }

  // onto the canvas itself. `again` says that only the moving edge is to be drawn anew
  show(o: Shown, again = false) {
    const { gl, canvas } = this;
    const { view } = o;
    if (canvas.width !== view.w) canvas.width = view.w;
    if (canvas.height !== view.h) canvas.height = view.h;
    const same = again && this.last?.w === view.w && this.last.h === view.h;
    const made = same ? this.last! : this.draw(view);
    if (!same) {
      this.pool.give(this.last);
      this.last = made;
    }
    const { size } = this.photo;
    const { x, y, w, h } = o.frame ?? { x: 0, y: 0, ...size };
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, view.w, view.h);
    this.screen.run({
      ...{
        pic: made.tex,
        view: [view.w, view.h],
        corner: [view.x, view.y],
        size: [size.w, size.h],
      },
      ...{
        span: [view.w / view.zoom, view.h / view.zoom],
        frame: [x, y, w, h],
        dim: o.frame ? 0.72 : 1,
      },
      ...{ paper: o.paper, squares: o.squares, unit: o.unit },
      ...{
        ants: !!o.ants,
        chosen: o.ants ? this.chosenAs(o.ants.chosen) : this.blank,
        time: o.ants?.time ?? 0,
      },
    });
  }

  // one layer without the others, or for an adjustment what it is laid over
  alone(view: View, id: string): Uint8ClampedArray<ArrayBuffer> | null {
    const { layers } = this.photo;
    const i = layers.findIndex((l) => l.id === id);
    const l = { ...layers[i], ...this.trial.get(id) } as Layer;
    if (l.type === "adjust") {
      const under = layers[i - 1];
      return under ? this.read(view, under.id) : null;
    }
    const nothing = this.pool.take(view.w, view.h);
    const top = l.type && this.top(l, view, nothing);
    this.pool.give(nothing);
    return top ? plain(this.bytesOf(top)) : null;
  }

  // px of a part of the picture, not multiplied with how see-through they are
  read(view: View, last?: string): Uint8ClampedArray<ArrayBuffer> {
    return plain(this.bytesOf(this.draw(view, last)));
  }
  // the way painted pieces are kept
  readRaw(view: View): Uint8Array<ArrayBuffer> {
    return this.bytesOf(this.draw(view));
  }
  // how far beyond a part one has to look for the part to come out right
  get reach(): number {
    const { layers, size } = this.photo;
    return layers.reduce((n, l) => n + (l.visible ? reachOf(settled(l.develop), size) : 0), 0);
  }
  // after work that took more room than the screen does
  rest() {
    this.pool.empty();
    this.bytesPool?.empty();
  }
  // gives the target back too
  private bytesOf(made: Target) {
    const { gl } = this;
    const flat = this.flat(made);
    this.done(made);
    const out = new Uint8Array(flat.w * flat.h * 4);
    gl.bindFramebuffer(gl.FRAMEBUFFER, flat.fbo);
    gl.readPixels(0, 0, flat.w, flat.h, gl.RGBA, gl.UNSIGNED_BYTE, out);
    this.bytes.give(flat);
    return out;
  }
  private bytesPool: Pool | null = null;
  private get bytes() {
    this.bytesPool ??= new Pool(this.gl, "rgba");
    return this.bytesPool;
  }
  // the same in whole steps of 255, which can be read back
  flat(t: Target): Target {
    const into = this.bytes.take(t.w, t.h);
    onto(this.gl, into);
    this.developer.copy(t);
    return into;
  }
  giveFlat(t: Target) {
    this.bytes.give(t);
  }

  close() {
    for (const s of [...this.pixels.values(), ...this.masks.values()]) s.close();
    this.pool.give(this.last);
    this.pool.empty();
    this.bytesPool?.empty();
    if (this.ants) this.gl.deleteTexture(this.ants.tex);
    this.developer.close();
    for (const r of this.runs.values()) this.gl.deleteTexture(r.tex);
    this.gl.getExtension("WEBGL_lose_context")?.loseContext();
  }
}

export function plain(px: Uint8Array): Uint8ClampedArray<ArrayBuffer> {
  const out = new Uint8ClampedArray(px.buffer as ArrayBuffer, px.byteOffset, px.byteLength);
  for (let i = 0; i < out.length; i += 4) {
    const a = out[i + 3]!;
    if (a === 255 || !a) continue;
    for (let c = 0; c < 3; c++) out[i + c] = (out[i + c]! * 255) / a;
  }
  return out;
}
