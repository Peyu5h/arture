import { drawText, layoutText } from "@arture/engine";
import type { NodeOf } from "@arture/schema";
import type { VideoSample } from "mediabunny";
import {
  type ClipOf,
  type Cut,
  endOf,
  isVisual,
  type Project,
  type VisualClip,
} from "../model/schema";

export type Ctx = CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D;
export type Picture = VideoSample | ImageBitmap;

// visual clips on show at a frame, back to front
export function layersAt(cut: Cut, frame: number): VisualClip[] {
  const out: VisualClip[] = [];
  for (const t of cut.tracks) {
    if (t.hidden) continue;
    for (const c of t.clips) {
      if (c.start > frame) break;
      if (isVisual(c) && frame < endOf(c)) out.push(c);
    }
  }
  return out;
}

// draws one frame of the edit; the context is already scaled to project pixels
export function compose(
  ctx: Ctx,
  cut: Cut,
  frame: number,
  picture: (c: ClipOf<"video"> | ClipOf<"image">) => Picture | null,
) {
  const { w, h, background } = cut.project;
  // the whole canvas, since rounding can leave it a hair larger than the project
  ctx.save();
  ctx.resetTransform();
  ctx.fillStyle = background;
  ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height);
  ctx.restore();
  for (const c of layersAt(cut, frame)) {
    if (c.opacity <= 0) continue;
    ctx.save();
    ctx.globalAlpha = c.opacity;
    ctx.translate(w / 2 + c.x, h / 2 + c.y);
    ctx.scale(c.scale, c.scale);
    if (c.type === "text") text(ctx, c);
    else {
      const p = picture(c);
      if (p) {
        const pw = "displayWidth" in p ? p.displayWidth : p.width;
        const ph = "displayHeight" in p ? p.displayHeight : p.height;
        const k = Math.min(w / pw, h / ph);
        const box = [(-pw * k) / 2, (-ph * k) / 2, pw * k, ph * k] as const;
        if ("draw" in p) p.draw(ctx, ...box);
        else ctx.drawImage(p, ...box);
      }
    }
    ctx.restore();
  }
}

function text(ctx: Ctx, c: ClipOf<"text">) {
  const { node, left, width, height, pad } = block(ctx, c);
  if (c.background && width) {
    ctx.fillStyle = c.background;
    ctx.beginPath();
    const [px, py] = pad;
    ctx.roundRect(
      -width / 2 - px,
      -height / 2 - py,
      width + px * 2,
      height + py * 2,
      c.size * 0.12,
    );
    ctx.fill();
  }
  ctx.translate(-left - width / 2, -height / 2);
  drawText(ctx, node);
}

// clips are replaced, not changed, so one engine text node per clip keeps its layout cached
const nodes = new WeakMap<object, NodeOf<"text">>();
function nodeOf(c: ClipOf<"text">) {
  let n = nodes.get(c);
  if (!n) {
    n = {
      id: c.id,
      type: "text",
      parentId: null,
      index: "a0",
      x: 0,
      y: 0,
      w: c.w,
      h: 0,
      rotation: 0,
      opacity: 1,
      visible: true,
      locked: false,
      sizingW: "fixed",
      sizingH: "hug",
      runs: [{ text: c.text, font: c.font, weight: c.weight, size: c.size, color: c.color }],
      align: c.align,
      valign: "top",
      lineHeight: 1.15,
      autoSize: "height",
    };
    nodes.set(c, n);
  }
  return n;
}

// the words themselves, without the empty space the wrap width leaves beside them
function block(ctx: Ctx, c: ClipOf<"text">) {
  const node = nodeOf(c);
  const { width, height } = layoutText(ctx, node);
  const free = c.w - width;
  const left = c.align === "left" ? 0 : c.align === "right" ? free : free / 2;
  const pad = c.background ? [c.size * 0.32, c.size * 0.12] : [0, 0];
  return { node, left, width, height, pad: pad as [number, number] };
}

// size of a clip's box in project pixels before its own scale, for outlines and hit tests
export function clipSize(
  ctx: Ctx,
  c: VisualClip,
  project: Project,
  source?: { w: number; h: number },
) {
  if (c.type === "text") {
    const { width, height, pad } = block(ctx, c);
    return { w: width + pad[0] * 2, h: height + pad[1] * 2 };
  }
  if (!source?.w || !source.h) return { w: project.w, h: project.h };
  const k = Math.min(project.w / source.w, project.h / source.h);
  return { w: source.w * k, h: source.h * k };
}
