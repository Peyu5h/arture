import {
  apply,
  type Box,
  boundsOf,
  inverse,
  type Matrix,
  matrixOf,
  type Spot,
} from "../model/place";
import { type Layer, SIDE, TILE } from "../model/schema";
import type { Raster } from "../select/raster";
import { drop, type Gl, mat3, onto, Pass, type Target, target, texture } from "./gl";
import type { Renderer } from "./renderer";
import { COVER, PAINT } from "./shaders";
import { keyOf, type Sheet } from "./sheet";

export const MODES = [
  "paint",
  "erase",
  "clone",
  "lighten",
  "darken",
  "blur",
  "sharpen",
  "saturate",
  "desaturate",
  "run",
  // step by step, with a method of its own
  "smudge",
] as const;
export type Mode = (typeof MODES)[number];
export type Tip = Spot & { r: number };
export type How = {
  mode: Mode;
  // how much of it at most, 0 to 1
  amount: number;
  color?: readonly number[];
  // from which px of the picture a copy is taken, counted from the one it goes to
  from?: Spot;
  // a run of colours between two spots of the picture; the second colour may be see-through
  run?: { a: Spot; b: Spot; to: readonly number[]; round: boolean };
};

// made once, as a stroke should not wait for them
export const brushes = (gl: Gl) => ({ cover: new Pass(gl, COVER), paint: new Pass(gl, PAINT) });
export type Brushes = ReturnType<typeof brushes>;

const firstOf = (px: Uint8Array) => {
  const out = new Uint8Array(px.length / 4);
  for (let i = 0; i < out.length; i++) out[i] = px[i * 4]!;
  return out;
};

// one stroke, fill or run on the px or the mask of a layer. it is drawn anew from what was there
// each time, so nothing is final until `finish`
export class Painter {
  private base: Target;
  private cover: Target;
  private passes: Brushes;
  private toPicture: Matrix;
  private fromPicture: Matrix;
  // px of the picture to one of the layer
  private grain: number;
  private chosen: WebGLTexture | null = null;
  private was: Target | null = null;
  // what has been covered, in px of the texture
  private dirty: Box | null = null;
  private gl: Gl;
  private sheet: Sheet;
  private box: Box;

  constructor(
    private renderer: Renderer,
    private layer: Layer,
    private on: "pixels" | "mask",
    // painting stays inside of it
    within: Raster | null,
  ) {
    const { gl, photo } = renderer;
    this.gl = gl;
    this.toPicture = matrixOf(layer, layer.size);
    this.fromPicture = inverse(this.toPicture);
    this.grain = Math.sqrt(
      Math.abs(this.toPicture[0] * this.toPicture[3] - this.toPicture[1] * this.toPicture[2]),
    );
    const base = photo.mask(layer.id)?.base ?? 1;
    this.sheet = on === "mask" ? renderer.maskSheet(layer.id, base) : renderer.sheetOf(layer)!;
    this.sheet.held = true;
    this.sheet.hold(this.room());
    this.box = this.sheet.box;
    const { w, h } = this.box;
    this.base = target(gl, w, h, this.sheet.as);
    this.cover = target(gl, w, h, "one");
    this.passes = renderer.brushes;
    onto(gl, this.cover, true);
    this.blit(this.sheet.target!, this.base, { x: 0, y: 0, w, h });
    if (within) {
      this.chosen = texture(gl, within.w, within.h, "one");
      this.upload(this.chosen, within);
    }
  }

  // whole pieces that hold the picture, as far as a graphics card can take it, and the layer itself
  private room(): Box {
    const { w, h } = this.renderer.photo.size;
    const corners = [
      [0, 0],
      [w, 0],
      [w, h],
      [0, h],
    ].map(([x, y]) => apply(this.fromPicture, { x: x!, y: y! }));
    const [lw, lh] = this.layer.size;
    const own = { x: 0, y: 0, w: lw, h: lh };
    const seen = boundsOf([...corners, { x: 0, y: 0 }, { x: lw, y: lh }]);
    const { x, y, w: bw, h: bh } = seen.w <= SIDE && seen.h <= SIDE ? seen : own;
    const down = (v: number) => Math.floor((v + 1e-6) / TILE) * TILE;
    const up = (v: number) => Math.ceil((v - 1e-6) / TILE) * TILE;
    return { x: down(x), y: down(y), w: up(x + bw) - down(x), h: up(y + bh) - down(y) };
  }

  private upload(tex: WebGLTexture, { w, h, data }: Raster) {
    const { gl } = this;
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
    gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, w, h, gl.RED, gl.UNSIGNED_BYTE, data);
  }
  private blit(from: Target, to: Target, { x, y, w, h }: Box) {
    const { gl } = this;
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER, from.fbo);
    gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, to.fbo);
    gl.blitFramebuffer(x, y, x + w, y + h, x, y, x + w, y + h, gl.COLOR_BUFFER_BIT, gl.NEAREST);
  }
  // the px of the texture that a part of the picture falls on
  private reach(spots: Spot[], more: number): Box | null {
    const b = boundsOf(spots.map((s) => apply(this.fromPicture, s)));
    const edge = more / this.grain + 2;
    const x = Math.max(0, Math.floor(b.x - this.box.x - edge));
    const y = Math.max(0, Math.floor(b.y - this.box.y - edge));
    const w = Math.min(this.box.w, Math.ceil(b.x + b.w - this.box.x + edge)) - x;
    const h = Math.min(this.box.h, Math.ceil(b.y + b.h - this.box.y + edge)) - y;
    return w > 0 && h > 0 ? { x, y, w, h } : null;
  }
  private soil(b: Box) {
    const { dirty: d } = this;
    this.dirty = d
      ? boundsOf([d, { x: d.x + d.w, y: d.y + d.h }, b, { x: b.x + b.w, y: b.y + b.h }])
      : b;
  }

  // lays the brush down from one spot of the picture to the next; what is covered twice is not
  // covered more. answers which part has to be painted anew
  line(a: Tip, b: Tip, hardness: number): Box | null {
    const { gl } = this;
    const part = this.reach([a, b], Math.max(a.r, b.r));
    if (!part) return null;
    this.within(this.cover, part, () => {
      gl.enable(gl.BLEND);
      gl.blendEquation(gl.MAX);
      this.covers({ a: [a.x, a.y], b: [b.x, b.y], r: [a.r, b.r], hardness });
      gl.blendEquation(gl.FUNC_ADD);
      gl.disable(gl.BLEND);
    });
    this.soil(part);
    return part;
  }
  // covers what a raster of the picture says, or everything that may be painted on
  fill(raster: Raster | null): Box {
    const { gl } = this;
    const all = { x: 0, y: 0, w: this.box.w, h: this.box.h };
    const tex = texture(gl, raster?.w ?? 1, raster?.h ?? 1, "one");
    this.upload(tex, raster ?? { w: 1, h: 1, data: new Uint8Array([255]) });
    this.within(this.cover, all, () => this.covers({ drawn: tex, given: true }));
    gl.deleteTexture(tex);
    this.soil(all);
    return all;
  }
  private covers(what: Parameters<Pass["run"]>[0]) {
    const { w, h } = this.renderer.photo.size;
    this.passes.cover.run({
      ...{ toPicture: mat3(this.toPicture), corner: [this.box.x, this.box.y], grain: this.grain },
      ...{ size: [w, h], limited: !!this.chosen, chosen: this.chosen ?? this.renderer.blank },
      ...{ drawn: this.renderer.blank, given: false, ...what },
    });
  }

  // pulls the px along from one spot to the next. every step starts from what the last one left
  smudge(a: Tip, b: Tip, hardness: number, amount: number) {
    const { gl } = this;
    const now = this.sheet.target!;
    const part = this.reach([a, b], b.r);
    if (!part) return;
    this.was ??= target(gl, this.box.w, this.box.h, this.sheet.as);
    this.blit(now, this.was, part);
    this.within(this.cover, part, () => {
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
    });
    this.line(b, b, hardness);
    const how: How = { mode: "clone", amount, from: { x: a.x - b.x, y: a.y - b.y } };
    this.paint(part, how, this.was);
  }

  // the px of a part of the layer as they were, and how much of each is covered
  read(part: Box) {
    const { gl } = this;
    const { x, y, w, h } = part;
    const get = (t: Target) => {
      const px = new Uint8Array(w * h * 4);
      gl.bindFramebuffer(gl.FRAMEBUFFER, t.fbo);
      gl.readPixels(x, y, w, h, gl.RGBA, gl.UNSIGNED_BYTE, px);
      return px;
    };
    return { w, h, data: get(this.base), cover: firstOf(get(this.cover)) };
  }
  // the covered part with room round it, inside of what there is
  around(more: number): Box | null {
    const { dirty: d, box } = this;
    if (!d) return null;
    const [x, y] = [Math.max(0, d.x - more), Math.max(0, d.y - more)];
    const [r, b] = [Math.min(box.w, d.x + d.w + more), Math.min(box.h, d.y + d.h + more)];
    return { x, y, w: r - x, h: b - y };
  }
  // px that were worked out elsewhere
  write({ x, y, w, h }: Box, px: Uint8Array) {
    const { gl } = this;
    gl.bindTexture(gl.TEXTURE_2D, this.sheet.target!.tex);
    gl.texSubImage2D(gl.TEXTURE_2D, 0, x, y, w, h, gl.RGBA, gl.UNSIGNED_BYTE, px);
    this.sheet.painted();
  }

  private within(t: Target, { x, y, w, h }: Box, draw: () => void) {
    const { gl } = this;
    onto(gl, t);
    gl.enable(gl.SCISSOR_TEST);
    gl.scissor(x, y, w, h);
    draw();
    gl.disable(gl.SCISSOR_TEST);
  }

  // a part of the layer as it was, with what is covered painted on it
  paint(part: Box, how: How, base = this.base) {
    const { size } = this.renderer.photo;
    const [a, b] = [how.run?.a ?? { x: 0, y: 0 }, how.run?.b ?? { x: 1, y: 0 }];
    // a shift of the picture as a shift of the layer
    const zero = apply(this.fromPicture, { x: 0, y: 0 });
    const from = how.from ? apply(this.fromPicture, how.from) : zero;
    this.within(this.sheet.target!, part, () =>
      this.passes.paint.run({
        ...{ base: base.tex, cover: this.cover.tex },
        ...{
          mode: MODES.indexOf(how.mode),
          toPicture: mat3(this.toPicture),
          corner: [this.box.x, this.box.y],
        },
        ...{ amount: how.amount, tint: how.color ?? [0, 0, 0, 1], single: this.on === "mask" },
        ...{ from: [from.x - zero.x, from.y - zero.y], a: [a.x, a.y], b: [b.x, b.y] },
        ...{ last: how.run?.to ?? [0, 0, 0, 0], round: !!how.run?.round },
        step_: Math.max(1, Math.max(size.w, size.h) / 1600 / this.grain),
      }),
    );
    this.sheet.painted();
  }

  // the pieces that were touched, with their px; null where nothing is left to keep
  finish(): Map<string, Uint8Array<ArrayBuffer> | null> {
    const out = new Map<string, Uint8Array<ArrayBuffer> | null>();
    const { dirty: d, box, gl, sheet } = this;
    if (d) {
      const kept = this.on === "mask" ? sheet.base * 255 : 0;
      const bare = this.on === "mask" || this.layer.type !== "picture";
      gl.bindFramebuffer(gl.FRAMEBUFFER, sheet.target!.fbo);
      const whole = new Uint8Array(TILE * TILE * 4);
      for (let y = Math.floor(d.y / TILE); y * TILE < d.y + d.h; y++)
        for (let x = Math.floor(d.x / TILE); x * TILE < d.x + d.w; x++) {
          gl.readPixels(x * TILE, y * TILE, TILE, TILE, gl.RGBA, gl.UNSIGNED_BYTE, whole);
          const px = this.on === "mask" ? firstOf(whole) : whole.slice();
          const key = keyOf(x + box.x / TILE, y + box.y / TILE);
          out.set(key, bare && px.every((v) => v === kept) ? null : px);
        }
    }
    this.close();
    return out;
  }
  // says which names the pieces were given
  named(pieces: ReadonlyMap<string, string | null>) {
    this.sheet.painted(pieces);
  }
  // as if nothing had been done
  cancel() {
    if (this.dirty) this.blit(this.base, this.sheet.target!, this.dirty);
    this.sheet.painted();
    this.close();
  }
  private close() {
    this.sheet.held = false;
    drop(this.gl, this.base);
    drop(this.gl, this.cover);
    drop(this.gl, this.was);
    if (this.chosen) this.gl.deleteTexture(this.chosen);
  }
}
