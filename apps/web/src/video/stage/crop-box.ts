// the part of a picture that stays, as it is seen: 0 to 1 from its left and top
export interface Part {
  x: number;
  y: number;
  w: number;
  h: number;
}
const LEAST = 0.05;
const clamp = (v: number, from: number, to: number) => Math.max(from, Math.min(to, v));

export const moved = (p: Part, dx: number, dy: number): Part => ({
  ...p,
  x: clamp(p.x + dx, 0, 1 - p.w),
  y: clamp(p.y + dy, 0, 1 - p.h),
});

// the largest part of a shape around the same middle; `ratio` is how wide it is for its height,
// counted in parts of the picture
export function shaped(p: Part, ratio: number): Part {
  const [cx, cy] = [p.x + p.w / 2, p.y + p.h / 2];
  const w = Math.min(1, ratio);
  const h = w / ratio;
  return { x: clamp(cx - w / 2, 0, 1 - w), y: clamp(cy - h / 2, 0, 1 - h), w, h };
}

// one side or corner pulled, -1 to 1 each way; what lies across from it stays
export function pulled(p: Part, u: number, v: number, dx: number, dy: number, ratio?: number) {
  const [right, bottom] = [p.x + p.w, p.y + p.h];
  const most = { w: u < 0 ? right : 1 - p.x, h: v < 0 ? bottom : 1 - p.y };
  let w = u ? clamp(p.w + u * dx, LEAST, most.w) : p.w;
  let h = v ? clamp(p.h + v * dy, LEAST, most.h) : p.h;
  if (ratio) {
    // the way it was pulled further leads, and the rest follows as far as there is room
    const wide = u && (!v || Math.abs(w - p.w) >= Math.abs(h - p.h) * ratio);
    const middle = { w: 2 * Math.min(p.x + p.w / 2, 1 - p.x - p.w / 2), h: 0 };
    middle.h = 2 * Math.min(p.y + p.h / 2, 1 - p.y - p.h / 2);
    const room = { w: u ? most.w : middle.w, h: v ? most.h : middle.h };
    w = Math.min(wide ? w : h * ratio, room.w, room.h * ratio);
    h = w / ratio;
  }
  return {
    x: u < 0 ? right - w : u ? p.x : p.x + (p.w - w) / 2,
    y: v < 0 ? bottom - h : v ? p.y : p.y + (p.h - h) / 2,
    w,
    h,
  };
}
