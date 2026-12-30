import type { Effect } from "../model/effect";
import { type Blend, type Crop, type Size, shownSize } from "../model/frame";
import { type Chroma, type Grade, gradeOf, isPlain, type Look, reachOf } from "../model/look";
import type { Mask } from "../model/mask";
import { type Clip, type Cut, type Footage, isFootage, type Project } from "../model/schema";
import { shaded } from "../model/transition";
import type { Ctx, Picture } from "./compose";
import type * as Effects from "./effects";
import type * as Shader from "./grade";
import { trace } from "./mask";

export const sizeOf = (p: Picture) =>
  "displayWidth" in p ? { w: p.displayWidth, h: p.displayHeight } : { w: p.width, h: p.height };

let shader: typeof Shader | undefined;
let effects: typeof Effects | undefined;
// fetched with the first look there is, and in place before a frame that needs it is drawn
export const loadShader = async () => {
  shader ??= await import("./grade");
};
export const loadEffects = async () => {
  effects ??= await import("./effects");
};
const toned = (c: Clip) => isFootage(c) && (!isPlain(c.look) || !!c.chroma);
const feathered = (c: Clip) => isFootage(c) && !!c.mask?.soft;
const changed = (c: Clip) => isFootage(c) && !!c.effects?.length;

// what drawing this edit still has to fetch, if anything
export function missing(cut: Cut): Promise<unknown> | null {
  const any = (is: (c: Clip) => boolean) => cut.tracks.some((t) => t.clips.some(is));
  const waits = [
    ...(!shader && (cut.project.backdrop === "blur" || any((c) => toned(c) || feathered(c)))
      ? [loadShader()]
      : []),
    ...(!effects && any((c) => changed(c) || ("transition" in c && shaded(c.transition?.type)))
      ? [loadEffects()]
      : []),
  ];
  return waits.length ? Promise.all(waits) : null;
}

type Part = Pick<Footage, "crop" | "flipX" | "flipY">;
// what is left of a picture after its crop, over a box around 0,0
function drawCropped(ctx: Ctx, p: Picture, c: Part, w: number, h: number) {
  const { w: pw, h: ph } = sizeOf(p);
  const { left, top, right, bottom }: Crop = c.crop ?? { left: 0, top: 0, right: 0, bottom: 0 };
  const from = [left * pw, top * ph, (1 - left - right) * pw, (1 - top - bottom) * ph] as const;
  ctx.save();
  // the crop is of the file, so it is mirrored with it
  if (c.flipX || c.flipY) ctx.scale(c.flipX ? -1 : 1, c.flipY ? -1 : 1);
  if ("draw" in p) p.draw(ctx, ...from, -w / 2, -h / 2, w, h);
  else ctx.drawImage(p, ...from, -w / 2, -h / 2, w, h);
  ctx.restore();
}

// one canvas for each size in use, since making them anew for every frame is slow
const cards: OffscreenCanvasRenderingContext2D[] = [];
function cardOf(w: number, h: number) {
  const i = cards.findIndex((c) => c.canvas.width === w && c.canvas.height === h);
  const card =
    i >= 0 ? cards.splice(i, 1)[0]! : new OffscreenCanvas(w, h).getContext("2d", { alpha: true })!;
  cards.unshift(card);
  cards.length = Math.min(cards.length, 4);
  card.resetTransform();
  card.globalCompositeOperation = "source-over";
  card.clearRect(0, 0, w, h);
  return card;
}

// how much of a blur's reach has to be left once it is worked out on a smaller picture
const SMOOTH = 8;
function toneInto(
  card: OffscreenCanvasRenderingContext2D,
  g: Grade,
  chroma: Chroma | undefined,
  fill: (on: OffscreenCanvasRenderingContext2D) => void,
) {
  const { width: w, height: h } = card.canvas;
  const part = Math.min(1, SMOOTH / Math.max(1, reachOf(g, h)));
  const [pw, ph] = [Math.ceil(w * part), Math.ceil(h * part)];
  const from = pw === w ? card : cardOf(pw, ph);
  fill(from);
  const done = shader?.graded(from.canvas, g, chroma);
  if (!done && from === card) return;
  card.resetTransform();
  card.globalCompositeOperation = "copy";
  card.imageSmoothingQuality = "high";
  card.drawImage(done ?? from.canvas, 0, 0, pw, ph, 0, 0, w, h);
}

const scaleOf = (ctx: Ctx) => {
  const m = ctx.getTransform();
  return Math.hypot(m.a, m.b);
};
const MOST = 4096;

// footage as it is set up, in a context whose 0,0 is its centre and whose unit is a project pixel
// before the clip's own scale, `seconds` into the clip
export function drawFootage(ctx: Ctx, c: Footage, p: Picture, project: Project, seconds: number) {
  const { w, h } = shownSize(sizeOf(p), project, c.crop);
  const short = Math.min(w, h);
  const round = (c.radius / 100) * short;
  if (!toned(c) && !changed(c) && !round && !c.mask && !c.shadow) drawCropped(ctx, p, c, w, h);
  else {
    // as many pixels as it takes on the canvas
    const k = Math.min(scaleOf(ctx), MOST / Math.max(w, h));
    const card = cardOf(Math.max(1, Math.round(w * k)), Math.max(1, Math.round(h * k)));
    const { width: cw, height: ch } = card.canvas;
    const fill = (on: OffscreenCanvasRenderingContext2D) => {
      const { width, height } = on.canvas;
      on.setTransform(width / w, 0, 0, height / h, width / 2, height / 2);
      drawCropped(on, p, c, w, h);
    };
    if (toned(c)) toneInto(card, gradeOf(c.look ?? {}), c.chroma, fill);
    else fill(card);
    if (c.effects) layOver(card, c.effects, seconds);
    card.setTransform(cw / w, 0, 0, ch / h, cw / 2, ch / 2);
    if (round) {
      card.globalCompositeOperation = "destination-in";
      card.beginPath();
      card.roundRect(-w / 2, -h / 2, w, h, round);
      card.fill();
    }
    if (c.mask) cutOut(card, c.mask, { w, h });
    ctx.save();
    if (c.shadow) {
      // shadows are counted in pixels of the canvas, whatever its scale
      const far = (c.shadow / 100) * short * scaleOf(ctx);
      ctx.shadowColor = `rgb(0 0 0 / ${0.2 + (c.shadow / 100) * 0.45})`;
      ctx.shadowBlur = far * 0.3;
      ctx.shadowOffsetY = far * 0.08;
    }
    ctx.drawImage(card.canvas, -w / 2, -h / 2, w, h);
    ctx.restore();
  }
  if (c.border?.size) {
    // inside the edge, so nothing around it moves
    const line = (c.border.size / 100) * short;
    ctx.strokeStyle = c.border.color;
    ctx.lineWidth = line;
    const r = Math.max(0, round - line / 2);
    if (c.mask) trace(ctx, c.mask, { w, h });
    else {
      ctx.beginPath();
      ctx.roundRect(-w / 2 + line / 2, -h / 2 + line / 2, w - line, h - line, r);
    }
    ctx.stroke();
  }
}

// a soft edge is worked out on a copy this large, since there is no detail in it
const EDGE = 360;
function cutOut(card: OffscreenCanvasRenderingContext2D, mask: Mask, size: Size) {
  const { width: w, height: h } = card.canvas;
  const over = (to: Ctx, tw: number, th: number) => {
    to.setTransform(tw / size.w, 0, 0, th / size.h, tw / 2, th / 2);
    trace(to, mask, size);
    to.fill();
  };
  const how = mask.out ? "destination-out" : "destination-in";
  if (!mask.soft || !shader) {
    card.globalCompositeOperation = how;
    over(card, w, h);
  } else {
    const k = Math.min(1, EDGE / Math.max(w, h));
    // one pixel off, or it could be the card itself
    const [sw, sh] = [Math.ceil(w * k) + 1, Math.ceil(h * k)];
    const small = cardOf(sw, sh);
    over(small, sw, sh);
    const soft = shader.graded(small.canvas, { ...gradeOf({}), blur: (mask.soft / 100) * 1.4 });
    card.resetTransform();
    card.globalCompositeOperation = how;
    card.drawImage(soft ?? small.canvas, 0, 0, sw, sh, 0, 0, w, h);
  }
  card.globalCompositeOperation = "source-over";
}

// lays effects over all that is on a canvas; nothing happens until they have been fetched
export function layOver(
  card: OffscreenCanvasRenderingContext2D,
  list: readonly Effect[],
  seconds: number,
) {
  const done = effects?.affected(card.canvas, list, seconds);
  if (!done) return;
  const { width: w, height: h } = card.canvas;
  card.resetTransform();
  card.globalCompositeOperation = "copy";
  card.drawImage(done, 0, 0, w, h, 0, 0, w, h);
  card.globalCompositeOperation = "source-over";
}

function cutTo({ width: w, height: h }: Ctx["canvas"], p: Picture) {
  const { w: pw, h: ph } = sizeOf(p);
  const card = cardOf(w, h);
  const k = Math.max(w / pw, h / ph);
  card.setTransform(1, 0, 0, 1, w / 2, h / 2);
  drawCropped(card, p, { flipX: false, flipY: false }, pw * k, ph * k);
  return card;
}

// a sample of a look: the picture cut to the canvas and toned
export function drawLook(ctx: Ctx, p: Picture, look: Look) {
  const { width: w, height: h } = ctx.canvas;
  const card = cutTo(ctx.canvas, p);
  const done = isPlain(look) ? null : shader?.graded(card.canvas, gradeOf(look));
  ctx.drawImage(done ?? card.canvas, 0, 0, w, h, 0, 0, w, h);
}

// and one of an effect, at a moment of it
export function drawEffect(ctx: Ctx, p: Picture, effect: Effect, seconds: number) {
  const card = cutTo(ctx.canvas, p);
  layOver(card, [effect], seconds);
  ctx.drawImage(card.canvas, 0, 0);
}

const COPY = 160;
// the same picture over the whole frame, soft and a little darker
export function drawBackdrop(ctx: Ctx, c: Footage, p: Picture, { w, h }: Project) {
  const { w: pw, h: ph } = shownSize(sizeOf(p), sizeOf(p), c.crop);
  const card = cardOf(COPY, Math.max(1, Math.round((COPY * h) / w)));
  const { width, height } = card.canvas;
  const k = Math.max(width / pw, height / ph) * 1.08;
  card.setTransform(1, 0, 0, 1, width / 2, height / 2);
  drawCropped(card, p, c, pw * k, ph * k);
  const soft = shader?.graded(card.canvas, gradeOf({ ...c.look, blur: 78, brightness: -28 }));
  ctx.save();
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(soft ?? card.canvas, 0, 0, width, height, -1, -1, w + 2, h + 2);
  ctx.restore();
}

export const MIXES: Record<Blend, GlobalCompositeOperation> = {
  normal: "source-over",
  darken: "darken",
  multiply: "multiply",
  "color-burn": "color-burn",
  lighten: "lighten",
  screen: "screen",
  "color-dodge": "color-dodge",
  add: "lighter",
  overlay: "overlay",
  "soft-light": "soft-light",
  "hard-light": "hard-light",
  difference: "difference",
  luminosity: "luminosity",
};
