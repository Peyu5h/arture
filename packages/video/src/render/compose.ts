import type { VideoSample } from "mediabunny";
import { shownSize } from "../model/frame";
import { type Prop, valueAt } from "../model/keys";
import { fadeAt, motionAt } from "../model/motion";
import {
  type ClipOf,
  type Cut,
  endOf,
  isFootage,
  isVisual,
  type Project,
  type VisualClip,
} from "../model/schema";
import { type Join, joinAt } from "../model/transition";
import { arrive, sway } from "./arrive";
import { captionsAt, drawCaption } from "./caption";
import { drawBackdrop, drawFootage, MIXES, sizeOf } from "./picture";
import { drawShape } from "./shape";
import { block, drawWords } from "./text";
import { transit } from "./transit";

export type Ctx = CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D;
export type Picture = VideoSample | ImageBitmap | HTMLCanvasElement | OffscreenCanvas;
type PictureOf = (c: ClipOf<"video"> | ClipOf<"image">) => Picture | null;

// one clip, or two while one gives way to the other
export interface Layer {
  clip: VisualClip;
  join: Join | null;
}

// what is on show at a frame, back to front
export function layersAt(cut: Cut, frame: number): Layer[] {
  return cut.tracks.flatMap((t) => {
    const i = t.hidden ? -1 : t.clips.findIndex((c) => frame < endOf(c));
    const clip = t.clips[i];
    if (!clip || clip.start > frame || !isVisual(clip)) return [];
    return [{ clip, join: joinAt(t.clips, i, frame) }];
  });
}

// every clip a frame needs a picture from
export const clipsAt = (cut: Cut, frame: number) =>
  layersAt(cut, frame).flatMap(({ clip, join }) => (join ? [join.out, join.into] : [clip]));

// draws one frame of the edit; the context is already scaled to project pixels
export function compose(ctx: Ctx, cut: Cut, frame: number, picture: PictureOf) {
  const { project } = cut;
  // the whole canvas, since rounding can leave it a hair larger than the project
  ctx.save();
  ctx.resetTransform();
  ctx.fillStyle = project.background;
  ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height);
  ctx.restore();
  const layers = layersAt(cut, frame);
  const back = project.backdrop === "blur" && layers.map((l) => l.clip).find(isFootage);
  const behind = back && picture(back);
  if (behind) drawBackdrop(ctx, back, behind, project);
  const draw = (c: VisualClip) => (to: Ctx) => drawClip(to, project, c, frame, picture);
  for (const { clip, join } of layers)
    if (join) {
      // the middle of the frame, so the first and last are as far from done as each other
      const p = (frame - join.from + 0.5) / join.dur;
      transit(ctx, join, p, project, draw(join.out), draw(join.into));
    } else draw(clip)(ctx);
  for (const { clip, style } of captionsAt(cut, frame))
    drawCaption(ctx, project, style, clip, frame - clip.start + 0.5);
}

function drawClip(ctx: Ctx, project: Project, c: VisualClip, frame: number, picture: PictureOf) {
  const { w, h, fps } = project;
  const at = frame - c.start;
  const now = (prop: Prop) => valueAt(c, prop, at);
  const alpha = now("opacity") * fadeAt(c, at + 0.5);
  if (alpha <= 0) return;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.globalCompositeOperation = MIXES[c.blend];
  ctx.translate(w / 2 + now("x"), h / 2 + now("y"));
  ctx.rotate((now("rotation") * Math.PI) / 180);
  ctx.scale(now("scale"), now("scale"));
  if (c.type === "text") drawWords(ctx, c, at + 0.5, fps);
  else {
    const p = c.type === "shape" ? undefined : picture(c);
    const box = c.type === "shape" ? c : p && shownSize(sizeOf(p), project, c.crop);
    if (box) {
      const unit = Math.min(box.w, box.h) * 0.5;
      sway(ctx, c.loop, at, unit);
      arrive(ctx, motionAt(c, at + 0.5), box, unit, () =>
        c.type === "shape" ? drawShape(ctx, c) : drawFootage(ctx, c, p!, project, at / fps),
      );
    }
  }
  ctx.restore();
}

// a clip's box in project pixels before its own scale, for outlines and hit tests. dx and dy go
// from its x and y to the middle of the box
export function clipSize(
  ctx: Ctx,
  c: VisualClip,
  project: Project,
  source?: { w: number; h: number },
) {
  if (c.type === "text") {
    const { width, height, pad, dx, dy } = block(ctx, c);
    return { w: width + pad[0] * 2, h: height + pad[1] * 2, dx, dy };
  }
  const mid = { dx: 0, dy: 0 };
  if (c.type === "shape") return { w: c.w, h: c.h, ...mid };
  return { ...shownSize(source ?? { w: 0, h: 0 }, project, c.crop), ...mid };
}
