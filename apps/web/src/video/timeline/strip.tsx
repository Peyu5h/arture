import { type Asset, beatsIn, type Clip, sourceAt, timelineAt } from "@arture/video";
import { loudness, stepFor, type Thumb } from "@arture/video/media";
import { useEffect, useRef } from "react";
import type { Session } from "../session";

const BAR = 3;
const WAVE = 14;
const LABEL = 16;
// the least between two beats that are shown
const DOTS = 7;

export interface StripProps {
  session: Session;
  clip: Clip;
  asset: Asset;
  width: number;
  height: number;
  scale: number;
  // the part worth drawing, in pixels from the clip's left edge
  from: number;
  to: number;
  theme: string | undefined;
}

// the frames and the sound inside a clip, drawn only where they can be seen
export function Strip(p: StripProps) {
  const ref = useRef<HTMLCanvasElement>(null);
  const left = Math.max(0, p.from);
  const width = Math.min(p.width, p.to) - left;
  const props = useRef(p);
  props.current = p;

  useEffect(() => {
    let raf = 0;
    const later = () => {
      raf ||= requestAnimationFrame(() => {
        raf = 0;
        if (ref.current) paint(ref.current, props.current);
      });
    };
    const offs = [p.session.thumbs.onReady(later), p.session.peaks.onReady(later)];
    return () => {
      cancelAnimationFrame(raf);
      for (const off of offs) off();
    };
  }, [p.session]);

  useEffect(() => {
    if (ref.current) paint(ref.current, props.current);
  });

  if (width <= 0) return null;
  return (
    <canvas
      ref={ref}
      aria-hidden
      className="pointer-events-none absolute top-0 text-fg-muted"
      style={{ left, width, height: p.height }}
    />
  );
}

function paint(canvas: HTMLCanvasElement, p: StripProps) {
  const dpr = Math.min(2, devicePixelRatio);
  const left = Math.max(0, p.from);
  const width = Math.min(p.width, p.to) - left;
  const w = Math.round(width * dpr);
  const h = Math.round(p.height * dpr);
  if (canvas.width !== w || canvas.height !== h) {
    canvas.width = w;
    canvas.height = h;
  }
  const ctx = canvas.getContext("2d")!;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, width, p.height);
  const colour = getComputedStyle(canvas).color;
  const { asset, clip } = p;
  // sound taken off a video has only its wave
  const seen = clip.type === "video" || clip.type === "image";
  if (seen) pictures(ctx, p, left, width);
  if ("volume" in clip && asset.sound && !held(clip)) {
    const band = seen ? WAVE : p.height - LABEL;
    if (seen) {
      ctx.fillStyle = "rgb(0 0 0 / 0.5)";
      ctx.fillRect(0, p.height - band, width, band);
    }
    ctx.fillStyle = seen ? "rgb(255 255 255 / 0.85)" : colour;
    wave(ctx, p, clip, left, width, band);
    if (clip.type === "audio") {
      ctx.fillStyle = getComputedStyle(canvas).getPropertyValue("--selection");
      beats(ctx, p, clip, left, width);
    }
  }
}

// one picture for as long as it lasts, laid out as a photo is
const held = (c: Clip) => c.type === "video" && c.still;

// where a width on screen falls in the source, and the way back, whatever the clip's speed
function ruler({ clip, scale }: StripProps, left: number) {
  const take = "in" in clip && !held(clip) ? clip : { in: 0, start: clip.start };
  return {
    // source frames under so many pixels
    frames: (px: number) => sourceAt(take, clip.start + px / scale) - take.in,
    first: sourceAt(take, clip.start + left / scale),
    x: (source: number) => (timelineAt(take, source) - clip.start) * scale - left,
  };
}

// tiles are laid out from the start of the source, so trimming the front does not shuffle them
function pictures(ctx: CanvasRenderingContext2D, p: StripProps, left: number, width: number) {
  const { asset, clip, session } = p;
  const { fps } = session.tl.store.project;
  const tile = Math.max(8, (p.height * asset.w) / asset.h || p.height);
  const at = ruler(p, left);
  if ("ramp" in clip && clip.ramp) {
    const step = stepFor(((tile / p.scale) * clip.speed) / fps);
    for (let x = Math.floor(left / tile) * tile; x < left + width; x += tile) {
      const seconds = sourceAt(clip, clip.start + x / p.scale) / fps;
      const pic = session.thumbs.video(asset.id, Math.min(seconds, asset.seconds - 0.05), step);
      if (pic) ctx.drawImage(pic, x - left, 0, tile + 0.5, p.height);
    }
    return;
  }
  const long = at.frames(tile);
  const step = stepFor(long / fps);
  for (let k = Math.floor(at.first / long); at.x(k * long) < width; k++) {
    let pic: Thumb | null;
    if (asset.kind === "image") pic = session.thumbs.image(asset.id);
    else {
      const from = "in" in clip ? clip.in : 0;
      const seconds = (held(clip) ? from : Math.max(from, k * long)) / fps;
      pic = session.thumbs.video(asset.id, Math.min(seconds, asset.seconds - 0.05), step);
    }
    if (pic) ctx.drawImage(pic, at.x(k * long), 0, tile + 0.5, p.height);
  }
}

function beats(
  ctx: CanvasRenderingContext2D,
  p: StripProps,
  clip: Extract<Clip, { type: "audio" }>,
  left: number,
  width: number,
) {
  ctx.beginPath();
  let last = -DOTS;
  for (const b of beatsIn(clip)) {
    const x = (b - clip.start) * p.scale - left;
    // far out they would be one line
    if (x < 0 || x > width || x - last < DOTS) continue;
    last = x;
    ctx.moveTo(x + 1.5, p.height - 4);
    ctx.arc(x, p.height - 4, 1.5, 0, Math.PI * 2);
  }
  ctx.fill();
}

function wave(
  ctx: CanvasRenderingContext2D,
  p: StripProps,
  clip: Extract<Clip, { volume: number }>,
  left: number,
  width: number,
  band: number,
) {
  const { fps } = p.session.tl.store.project;
  const middle = p.height - band / 2;
  const at = ruler(p, left);
  const long = at.frames(BAR);
  // bars are placed on the source too, so they do not shimmer while an edge is dragged
  ctx.beginPath();
  for (let i = Math.floor(at.first / long); at.x(i * long) <= width; i++) {
    const x = at.x(i * long);
    const v = p.session.peaks.max(p.asset.id, (i * long) / fps, ((i + 1) * long) / fps);
    const loud = loudness(clip, clip.start + (x + left) / p.scale);
    const size = v === null ? 1 : Math.max(1, Math.min(1, v * loud) * (band - 4));
    ctx.rect(x, middle - size / 2, BAR - 1, size);
  }
  ctx.fill();
}
