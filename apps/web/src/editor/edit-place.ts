import { fitRect } from "@arture/engine";
import { mirrored, type NodeOf, PHOTO_RATIOS } from "@arture/schema";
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
  const [fx, fy] = mirrored(n);
  const [dx, dy] = [(b.x + b.w / 2 - n.w / 2) * fx, (b.y + b.h / 2 - n.h / 2) * fy];
  return {
    x: round(n.x + n.w / 2 + dx * Math.cos(a) - dy * Math.sin(a) - b.w / 2, 100),
    y: round(n.y + n.h / 2 + dx * Math.sin(a) + dy * Math.cos(a) - b.h / 2, 100),
    w: b.w,
    h: b.h,
  };
}

// a part of the photo as a crop, no closer than 8 times
function closeOn(src: Size, b: Box) {
  const w = Math.max(b.w, src.w / 8);
  const h = Math.max(b.h, src.h / 8);
  const x = Math.min(src.w - w, Math.max(0, b.x + (b.w - w) / 2));
  const y = Math.min(src.h - h, Math.max(0, b.y + (b.h - h) / 2));
  const crop = {
    x: round((x + w / 2) / src.w),
    y: round((y + h / 2) / src.h),
    zoom: round(Math.min(src.w / w, src.h / h)),
  };
  return { x, y, w, h, set: { fit: "crop" as const, crop, radius: 0 } };
}

// closes the layer round what is left of the photo, which stays exactly where it was. the file
// keeps its full frame, so the crop can still open up again. a frame that showed another part of
// the photo would be left empty, so there the subject is brought in
export function placeCutout(n: Photo, src: Size, subject: Box): Place {
  const l = lie(n, src);
  const all = {
    x: subject.x * src.w,
    y: subject.y * src.h,
    w: subject.w * src.w,
    h: subject.h * src.h,
  };
  const x = Math.max(l.sx, all.x);
  const y = Math.max(l.sy, all.y);
  const seen = {
    x,
    y,
    w: Math.max(0, Math.min(l.sx + l.sw, all.x + all.w) - x),
    h: Math.max(0, Math.min(l.sy + l.sh, all.y + all.h) - y),
  };
  const away = seen.w * seen.h < (all.w * all.h) / 2;
  // a shape cut into the photo is part of the design, and a squashed photo cannot be cropped
  if (l.squashed) return {};
  const { set, ...b } = closeOn(src, away ? all : seen);
  if (n.mask)
    return away ? { crop: { ...set.crop, zoom: Math.min(set.crop.zoom, n.crop?.zoom ?? 1) } } : {};
  const k = away ? Math.min(n.w / b.w, n.h / b.h) : l.kx;
  const [w, h] = [round(b.w * k, 100), round(b.h * k, 100)];
  const at = away
    ? { x: (n.w - w) / 2, y: (n.h - h) / 2 }
    : { x: l.dx + (b.x - l.sx) * k, y: l.dy + (b.y - l.sy) * k };
  return { ...rebox(n, { ...at, w, h }), ...set };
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
