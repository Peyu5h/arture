import type { Settled } from "../model/looks";
import type { Size } from "../model/schema";
import { type Gl, onto, Pass, type Pool, type Target, texture } from "./gl";
import type { View } from "./renderer";
import { BLUR, COPY, DETAIL, DEVELOP, PIXELATE } from "./shaders";
import { bandsOf, developValues, isColoured, tableOf } from "./values";

// how far the wide look round a px goes, as a part of the longer side of the picture
const WIDE = 0.012;
// a blur wider than this is worked out on a smaller copy
const MOST = 6;

// how far from a px, in px of the picture, something may lie that changes it
export function reachOf(d: Settled, size: Size): number {
  const wide = d.clarity || d.highlights || d.shadows ? Math.max(size.w, size.h) * WIDE * 3 : 0;
  const near = d.sharpen || d.smooth ? 8 : 0;
  return (d.blur ?? 0) * 3 + (d.pixelate ?? 0) * 2 + wide + near;
}

// works out the settings of one layer on a picture of it
export class Developer {
  private blurred: Pass;
  private copying: Pass;
  private detail: Pass;
  private colour: Pass;
  private blocks: Pass;
  private table: WebGLTexture;
  private bands: WebGLTexture;
  constructor(
    private gl: Gl,
    private pool: Pool,
  ) {
    this.blurred = new Pass(gl, BLUR);
    this.copying = new Pass(gl, COPY);
    this.detail = new Pass(gl, DETAIL);
    this.colour = new Pass(gl, DEVELOP);
    this.blocks = new Pass(gl, PIXELATE);
    this.table = texture(gl, 256, 1, "half");
    this.bands = texture(gl, 256, 1, "half");
  }

  copy(from: Target) {
    this.copying.run({ pic: from.tex });
  }

  // `mine` says that the target it is given may be used up
  run(from: Target, d: Settled, view: View, size: Size, mine: boolean): Target {
    const { gl, pool } = this;
    const { w, h, zoom } = view;
    const long = Math.max(size.w, size.h) * zoom;
    let now = from;
    const step = (draw: (into: Target) => void) => {
      const next = pool.take(w, h);
      draw(next);
      if (now !== from || mine) pool.give(now);
      now = next;
    };
    const span = [w / zoom, h / zoom];
    const corner = [view.x, view.y];
    if (d.blur) step((into) => this.soften(now, d.blur! * zoom, into));
    if (d.pixelate) {
      const block = Math.max(1, d.pixelate);
      const soft = pool.take(w, h);
      this.soften(now, (block * zoom) / 3, soft);
      step((into) => {
        onto(gl, into);
        this.blocks.run({ pic: soft.tex, span, corner, block });
      });
      pool.give(soft);
    }
    const speck = Math.max(1, Math.max(size.w, size.h) / 1800);
    const local = !!d.highlights || !!d.shadows;
    if (d.clarity || d.sharpen || d.smooth) {
      const near = pool.take(w, h);
      const wide = pool.take(w, h);
      if (d.sharpen) this.soften(now, Math.max(0.6, 1.4 * zoom), near);
      if (d.clarity) this.soften(now, long * WIDE, wide);
      step((into) => {
        onto(gl, into);
        this.detail.run({
          pic: now.tex,
          near: near.tex,
          wide: wide.tex,
          px: [zoom / w, zoom / h],
          smooth_: (d.smooth ?? 0) / 100,
          sharpen: (d.sharpen ?? 0) / 100,
          clarity: (d.clarity ?? 0) / 100,
        });
      });
      pool.give(near);
      pool.give(wide);
    }
    if (isColoured(d)) {
      const wide = local ? pool.take(w, h) : null;
      if (wide) this.soften(now, long * WIDE, wide);
      const tabled = !!d.curves || !!d.levels;
      if (tabled) this.row(this.table, tableOf(d));
      if (d.mix) this.row(this.bands, bandsOf(d.mix));
      step((into) => {
        onto(gl, into);
        this.colour.run({
          pic: now.tex,
          wide: wide?.tex ?? now.tex,
          local,
          table: this.table,
          tabled,
          bands: this.bands,
          banded: !!d.mix,
          span,
          corner,
          size: [size.w, size.h],
          ...developValues(d),
          // as fine as film, and fainter from further away, where specks run together
          speck,
          grain: ((d.grain ?? 0) / 100) * Math.min(1, speck * zoom),
        });
      });
      pool.give(wide);
    }
    if (now === from && !mine) {
      step((into) => {
        onto(gl, into);
        this.copy(from);
      });
    }
    return now;
  }

  private row(tex: WebGLTexture, values: Float32Array) {
    const { gl } = this;
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, 256, 1, gl.RGBA, gl.FLOAT, values);
  }

  // `sigma` in px of what it is given
  soften(from: Target, sigma: number, into: Target) {
    const { gl, pool } = this;
    // halved step by step, which loses nothing that a blur would keep
    let small = from;
    let s = sigma;
    while (s > MOST && Math.min(small.w, small.h) > 8) {
      const half = pool.take(Math.ceil(small.w / 2), Math.ceil(small.h / 2));
      onto(gl, half);
      this.copy(small);
      if (small !== from) pool.give(small);
      small = half;
      s /= 2;
    }
    const sigma_ = Math.max(0.3, s);
    const across = pool.take(small.w, small.h);
    onto(gl, across);
    this.blurred.run({ pic: small.tex, dir: [1 / small.w, 0], sigma: sigma_ });
    const down = small === from ? into : small;
    onto(gl, down);
    this.blurred.run({ pic: across.tex, dir: [0, 1 / small.h], sigma: sigma_ });
    pool.give(across);
    if (down === into) return;
    onto(gl, into);
    this.copy(down);
    pool.give(down);
  }

  close() {
    this.gl.deleteTexture(this.table);
    this.gl.deleteTexture(this.bands);
  }
}
