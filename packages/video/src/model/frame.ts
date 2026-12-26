import { Color } from "@arture/schema";
import { z } from "zod";

const side = z.number().min(0).max(0.95).default(0);
export const Crop = z
  .object({ left: side, top: side, right: side, bottom: side })
  .refine((c) => c.left + c.right <= 0.98 && c.top + c.bottom <= 0.98, "crops everything away");
export type Crop = z.infer<typeof Crop>;

export const Border = z.object({
  size: z.number().min(0).max(20),
  color: Color,
});

export const Blend = z.enum([
  "normal",
  "darken",
  "multiply",
  "color-burn",
  "lighten",
  "screen",
  "color-dodge",
  "add",
  "overlay",
  "soft-light",
  "hard-light",
  "difference",
  "luminosity",
]);
export type Blend = z.infer<typeof Blend>;

export const Place = z.enum([
  "fit",
  "fill",
  "left",
  "right",
  "top",
  "bottom",
  "top-left",
  "top-right",
  "bottom-left",
  "bottom-right",
]);
export type Place = z.infer<typeof Place>;

export interface Size {
  w: number;
  h: number;
}
export type Placed = { x: number; y: number; scale: number; rotation: number; crop?: Crop | null };

// a picture at scale 1: all of it fits the frame, less what is cropped off
export function shownSize(source: Size, frame: Size, crop?: Crop): Size {
  if (!source.w || !source.h) return { w: frame.w, h: frame.h };
  const k = Math.min(frame.w / source.w, frame.h / source.h);
  return {
    w: source.w * k * (1 - (crop?.left ?? 0) - (crop?.right ?? 0)),
    h: source.h * k * (1 - (crop?.top ?? 0) - (crop?.bottom ?? 0)),
  };
}

const round = (n: number, by = 1000) => Math.round(n * by) / by;
const turnedSize = ({ w, h }: Size, degrees: number): Size => {
  const a = (degrees * Math.PI) / 180;
  const [cos, sin] = [Math.abs(Math.cos(a)), Math.abs(Math.sin(a))];
  return { w: w * cos + h * sin, h: w * sin + h * cos };
};

// how large it has to be to show whole in the frame, or to leave none of the frame empty
export function scaleTo(
  how: "fit" | "fill",
  c: { crop?: Crop | undefined; rotation: number },
  source: Size,
  frame: Size,
) {
  const size = shownSize(source, frame, c.crop);
  if (how === "fit") {
    const box = turnedSize(size, c.rotation);
    return round(Math.min(frame.w / box.w, frame.h / box.h));
  }
  // the frame turned the other way has to lie inside it. rounded up, or a hair would stay empty
  const need = turnedSize(frame, c.rotation);
  return Math.ceil(Math.max(need.w / size.w, need.h / size.h) * 1000 - 1e-6) / 1000;
}

// cropped to the shape of a box and just as large, turned by quarters at most
function filling(source: Size, frame: Size, rotation: number, box: Size) {
  const turn = Math.round(rotation / 90) * 90;
  const own = turn % 180 ? { w: box.h, h: box.w } : box;
  const wide = source.w / source.h / (own.w / own.h);
  const [x, y] = [Math.max(0, (1 - 1 / wide) / 2), Math.max(0, (1 - wide) / 2)];
  const cut = x > 0.002 || y > 0.002;
  const crop = cut ? { left: x, right: x, top: y, bottom: y } : undefined;
  const size = shownSize(source, frame, crop);
  return { rotation: turn, scale: round(own.w / size.w, 1e5), crop: crop ?? null };
}

// part of the frame a small picture in a corner takes, and how far it keeps from the sides
const [SMALL, GAP] = [0.34, 0.04];

export function placedAt(
  place: Place,
  c: { crop?: Crop | undefined; rotation: number },
  source: Size,
  frame: Size,
): Placed {
  if (place === "fit" || place === "fill")
    return { x: 0, y: 0, rotation: c.rotation, scale: scaleTo(place, c, source, frame) };
  const [w, h] = [frame.w, frame.h];
  if (place === "left" || place === "right") {
    const x = ((place === "left" ? -1 : 1) * w) / 4;
    return { x, y: 0, ...filling(source, frame, c.rotation, { w: w / 2, h }) };
  }
  if (place === "top" || place === "bottom") {
    const y = ((place === "top" ? -1 : 1) * h) / 4;
    return { x: 0, y, ...filling(source, frame, c.rotation, { w, h: h / 2 }) };
  }
  const rotation = Math.round(c.rotation / 90) * 90;
  const box = turnedSize(shownSize(source, frame, c.crop), rotation);
  const scale = round(Math.min((w * SMALL) / box.w, (h * SMALL) / box.h));
  const gap = Math.min(w, h) * GAP;
  const [x, y] = [(w - box.w * scale) / 2 - gap, (h - box.h * scale) / 2 - gap];
  return {
    x: Math.round(place.endsWith("left") ? -x : x),
    y: Math.round(place.startsWith("top") ? -y : y),
    scale,
    rotation,
  };
}

// a file put where another was: it takes the same place, cropped to the same shape
export function placedLike(
  c: { x: number; y: number; scale: number; rotation: number; crop?: Crop | undefined },
  was: Size,
  now: Size,
  frame: Size,
): Pick<Placed, "scale" | "crop"> {
  // what left no bars goes on leaving none, but not when it has been put somewhere of its own
  for (const how of ["fill", "fit"] as const)
    if (!c.x && !c.y && !c.crop && Math.abs(c.scale - scaleTo(how, c, was, frame)) < 0.005)
      return { scale: scaleTo(how, { rotation: c.rotation }, now, frame) };
  const size = shownSize(was, frame, c.crop);
  const box = { w: size.w * c.scale, h: size.h * c.scale };
  const { crop, scale } = filling(now, frame, 0, box);
  return { crop, scale };
}

type Cropped = {
  x: number;
  y: number;
  scale: number;
  rotation: number;
  flipX: boolean;
  flipY: boolean;
  crop?: Crop | undefined;
};
// where the middle of the whole picture is, of which a crop shows a part
export function wholeAt(c: Cropped, source: Size, frame: Size) {
  const { w, h } = shownSize(source, frame);
  const { left = 0, right = 0, top = 0, bottom = 0 } = c.crop ?? {};
  const x = ((left - right) / 2) * w * c.scale * (c.flipX ? -1 : 1);
  const y = ((top - bottom) / 2) * h * c.scale * (c.flipY ? -1 : 1);
  const a = (c.rotation * Math.PI) / 180;
  return {
    x: c.x - (x * Math.cos(a) - y * Math.sin(a)),
    y: c.y - (x * Math.sin(a) + y * Math.cos(a)),
  };
}

// another part of the picture: what stays in it does not move, unless it fitted or filled the
// frame, which it then goes on doing
export function recropped(c: Cropped, crop: Crop | undefined, source: Size, frame: Size) {
  const next = { ...c, crop };
  if (Math.abs(c.x) < 1 && Math.abs(c.y) < 1)
    for (const how of ["fit", "fill"] as const)
      if (Math.abs(c.scale - scaleTo(how, c, source, frame)) < 0.005)
        return { crop: crop ?? null, x: 0, y: 0, scale: scaleTo(how, next, source, frame) };
  const whole = wholeAt(c, source, frame);
  const now = wholeAt({ ...next, x: 0, y: 0 }, source, frame);
  const { scale } = c;
  return { crop: crop ?? null, x: round(whole.x - now.x), y: round(whole.y - now.y), scale };
}
