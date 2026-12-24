import { fitRect } from "@arture/engine";
import { type NodeOf, PHOTO_RATIOS } from "@arture/schema";
import type { Box } from "./geometry";

type Photo = NodeOf<"image">;
type Size = { w: number; h: number };
type Ratio = (typeof PHOTO_RATIOS)[number];
// where a layer goes and which part of its picture it shows
type Place = Partial<Pick<Photo, "x" | "y" | "w" | "h" | "fit" | "crop" | "radius">>;

const round = (v: number, k = 1e5) => Math.round(v * k) / k;
const shape = (r: Ratio) => {
  const [w, h] = r.split(":").map(Number) as [number, number];
  return w / h;
};
const apart = (a: number, b: number) => Math.abs(Math.log(a / b));

// how the photo lies in its layer: the part in view, where that is drawn, layer pixels per photo pixel
function lie(n: Photo, src: Size) {
  const r = fitRect(src.w, src.h, n.w, n.h, n.fit, n.crop);
  const [kx, ky] = [r.dw / r.sw, r.dh / r.sh];
  return { ...r, kx, ky, squashed: apart(kx, ky) > 0.01 };
}

// a box in the layer's own coordinates as a new layer box. a layer turns about its middle, so the
// new middle has to land where that point is drawn now
function rebox(n: Photo, b: Box): Place {
  const a = (n.rotation * Math.PI) / 180;
  const [dx, dy] = [b.x + b.w / 2 - n.w / 2, b.y + b.h / 2 - n.h / 2];
  return {
    x: round(n.x + n.w / 2 + dx * Math.cos(a) - dy * Math.sin(a) - b.w / 2, 100),
    y: round(n.y + n.h / 2 + dx * Math.sin(a) + dy * Math.cos(a) - b.h / 2, 100),
    w: b.w,
    h: b.h,
  };
}

// closes the layer round what is left of the photo, which stays exactly where it was. the file
// keeps its full frame, so the crop can still open up again
export function placeCutout(n: Photo, src: Size, subject: Box): Place {
  const l = lie(n, src);
  // a shape cut into the photo is part of the design, and a squashed photo cannot be cropped
  if (n.mask || l.squashed) return {};
  const left = Math.max(l.sx, subject.x * src.w);
  const top = Math.max(l.sy, subject.y * src.h);
  const right = Math.min(l.sx + l.sw, (subject.x + subject.w) * src.w);
  const bottom = Math.min(l.sy + l.sh, (subject.y + subject.h) * src.h);
  if (right <= left || bottom <= top) return {};
  // a crop goes no closer than 8 times
  const w = Math.max(right - left, src.w / 8);
  const h = Math.max(bottom - top, src.h / 8);
  const x = Math.min(src.w - w, Math.max(0, (left + right - w) / 2));
  const y = Math.min(src.h - h, Math.max(0, (top + bottom - h) / 2));
  return {
    ...rebox(n, {
      x: l.dx + (x - l.sx) * l.kx,
      y: l.dy + (y - l.sy) * l.kx,
      w: round(w * l.kx, 100),
      h: round(h * l.kx, 100),
    }),
    fit: "crop",
    crop: {
      x: round((x + w / 2) / src.w),
      y: round((y + h / 2) / src.h),
      zoom: round(Math.min(src.w / w, src.h / h)),
    },
    radius: 0,
  };
}

export const hasShape = (src: Size, r: Ratio) => apart(shape(r), src.w / src.h) < 0.03;
const cuts = (n: Photo, src: Size) => n.fit === "crop" && apart(n.w / n.h, src.w / src.h) > 0.03;
const closest = (to: number, from: readonly Ratio[] = PHOTO_RATIOS) =>
  from.toSorted((a, b) => apart(shape(a), to) - apart(shape(b), to))[0]!;

// the shape to expand to when nobody said: the frame's own when it cuts the photo, else the page's
export function ratioFor(n: Photo, src: Size, page: Size): Ratio {
  if (cuts(n, src)) return closest(n.w / n.h);
  const other = PHOTO_RATIOS.filter((r) => !hasShape(src, r));
  return closest(page.w / page.h, other);
}

// an expanded photo fills the frame that used to cut it; otherwise the layer grows, and the photo
// it started from stays where it was
export function placeExpanded(n: Photo, src: Size, out: Size, ratio: Ratio): Place {
  const whole = { x: 0.5, y: 0.5, zoom: 1 };
  if (cuts(n, src) && closest(n.w / n.h) === ratio) return { fit: "crop", crop: whole };
  const l = lie(n, src);
  // the old photo sits in the middle of the new one
  const k = Math.min(out.w / src.w, out.h / src.h);
  const [w, h] = [(out.w / k) * l.kx, (out.h / k) * l.ky];
  return {
    ...rebox(n, {
      x: l.dx - l.sx * l.kx - (w - src.w * l.kx) / 2,
      y: l.dy - l.sy * l.ky - (h - src.h * l.ky) / 2,
      w: round(w, 100),
      h: round(h, 100),
    }),
    ...(l.squashed ? { fit: "fill" as const } : { fit: "crop" as const, crop: whole }),
  };
}
