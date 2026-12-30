import type { Size } from "../model/frame";
import type { TransitionType } from "../model/style";
import type { Ctx } from "./compose";
import { trace } from "./mask";

export const smooth = (t: number) => t * t * (3 - 2 * t);
export const clamp = (t: number) => Math.max(0, Math.min(1, t));

type Opening = Extract<TransitionType, "circle" | "clock" | "blinds" | "tiles" | "heart" | "star">;
const SLATS = 8;
const ROWS = 5;
const SHAPE = { x: 0, y: 0, turn: 0, soft: 0, out: false };

// fills the part of the frame where the next picture is seen already, `k` of the way
export function uncover(c: Ctx, type: Opening, k: number, size: Size, flat: boolean) {
  const { w, h } = size;
  const px = c.canvas.width / w;
  const whole = (v: number) => Math.round(v * px) / px;
  c.beginPath();
  switch (type) {
    case "circle":
      c.arc(w / 2, h / 2, (k * Math.hypot(w, h)) / 2, 0, Math.PI * 2);
      break;
    case "clock":
      c.moveTo(w / 2, h / 2);
      c.arc(w / 2, h / 2, Math.hypot(w, h), -Math.PI / 2, (2 * k - 0.5) * Math.PI);
      break;
    case "blinds": {
      const slat = (flat ? w : h) / SLATS;
      for (let i = 0; i < SLATS; i++) {
        const at = whole(i * slat);
        const wide = whole((i + k) * slat) - at;
        if (flat) c.rect(at, 0, wide, h);
        else c.rect(0, at, w, wide);
      }
      break;
    }
    case "tiles": {
      const many = (side: number) => Math.max(2, Math.round((ROWS * side) / Math.min(w, h)));
      const [across, down] = [many(w), many(h)];
      const [tw, th] = [w / across, h / down];
      for (let i = 0; i < across * down; i++) {
        // scattered, and the same each time it is drawn
        const late = (i * 0.618034) % 1;
        const part = smooth(clamp((k * 1.4 - late) / 0.4)) / 2;
        if (!part) continue;
        const [x, y] = [((i % across) + 0.5) * tw, (Math.floor(i / across) + 0.5) * th];
        const [left, top] = [whole(x - tw * part), whole(y - th * part)];
        c.rect(left, top, whole(x + tw * part) - left, whole(y + th * part) - top);
      }
      break;
    }
    default: {
      // until its inside is as large as the frame
      const side = (Math.max(w, h) * k ** 1.5 * (type === "star" ? 6 : 4)) / 2;
      c.translate(w / 2, h / 2);
      trace(c, { ...SHAPE, shape: type, w: side / w, h: side / h }, size);
    }
  }
  c.fill();
}
