import type { Asset, Clip } from "@arture/video";
import { loudness, stepFor, type Thumb } from "@arture/video/media";
import { useEffect, useRef } from "react";
import type { Session } from "../session";

const BAR = 3;
const WAVE = 14;
const LABEL = 16;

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
  if (asset.kind !== "audio") pictures(ctx, p, left, width);
  if ("volume" in clip && asset.sound) {
    const overPicture = asset.kind === "video";
    const band = overPicture ? WAVE : p.height - LABEL;
    if (overPicture) {
      ctx.fillStyle = "rgb(0 0 0 / 0.5)";
      ctx.fillRect(0, p.height - band, width, band);
    }
    ctx.fillStyle = overPicture ? "rgb(255 255 255 / 0.85)" : colour;
    wave(ctx, p, clip, left, width, band);
  }
}

// tiles are laid out from the start of the source, so trimming the front does not shuffle them
function pictures(ctx: CanvasRenderingContext2D, p: StripProps, left: number, width: number) {
  const { asset, clip, scale, session } = p;
  const { fps } = session.tl.store.project;
  const tile = Math.max(8, (p.height * asset.w) / asset.h || p.height);
  const offset = "in" in clip ? clip.in * scale : 0;
  const perSecond = scale * fps;
  const step = stepFor(tile / perSecond);
  for (let k = Math.floor((offset + left) / tile); k * tile < offset + left + width; k++) {
    const x = k * tile - offset - left;
    let pic: Thumb | null;
    if (asset.kind === "image") pic = session.thumbs.image(asset.id);
    else {
      const at = Math.max("in" in clip ? clip.in / fps : 0, (k * tile) / perSecond);
      pic = session.thumbs.video(asset.id, Math.min(at, asset.seconds - 0.05), step);
    }
    if (pic) ctx.drawImage(pic, x, 0, tile + 0.5, p.height);
  }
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
  const perSecond = p.scale * fps;
  const offset = clip.in / fps;
  const middle = p.height - band / 2;
  // bars are placed on the source too, so they do not shimmer while an edge is dragged
  const first = Math.floor((offset * perSecond + left) / BAR);
  ctx.beginPath();
  for (let i = first; ; i++) {
    const x = i * BAR - offset * perSecond - left;
    if (x > width) break;
    const v = p.session.peaks.max(p.asset.id, (i * BAR) / perSecond, ((i + 1) * BAR) / perSecond);
    const loud = loudness(clip, clip.start + (x + left) / p.scale);
    const size = v === null ? 1 : Math.max(1, Math.min(1, v * loud) * (band - 4));
    ctx.rect(x, middle - size / 2, BAR - 1, size);
  }
  ctx.fill();
}
