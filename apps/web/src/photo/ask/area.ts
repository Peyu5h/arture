import type { Area } from "@arture/ai-client/photo";
import { feathered, inverted, type Raster } from "@arture/photo";
import type { Session } from "../session";

// fine enough for an edge that fades
const MOST = 1024;
const SOFT = 30;

// a part of the picture by its shape, as a raster of what lies in it; null when nothing is
// selected that it could be. what the photo is of has been looked for before
export function rasterFor(s: Session, a: Area, subject: Raster | null): Raster | null {
  if (a.shape === "chosen" || a.shape === "subject") {
    const it = a.shape === "chosen" ? s.chosen : subject;
    return it && a.around ? inverted(it) : it;
  }
  const { size } = s.photo;
  const k = Math.min(1, MOST / Math.max(size.w, size.h));
  const [w, h] = [Math.ceil(size.w * k), Math.ceil(size.h * k)];
  const ctx = new OffscreenCanvas(w, h).getContext("2d", { willReadFrequently: true })!;
  const { x = 0, y = 0, soft = SOFT } = a;
  const [bw, bh] = [((a.w ?? 100) * w) / 100, ((a.h ?? 100) * h) / 100];
  const [bx, by] = [(x * w) / 100, (y * h) / 100];
  let fade = 0;
  if (a.shape === "box" || a.shape === "round") {
    if (a.shape === "box") ctx.rect(bx, by, bw, bh);
    else ctx.ellipse(bx + bw / 2, by + bh / 2, bw / 2, bh / 2, 0, 0, Math.PI * 2);
    ctx.fill();
    fade = (Math.min(bw, bh) * soft) / 300;
  } else {
    // from an edge to as far as it goes, and gone there
    const upright = a.shape === "top" || a.shape === "bottom";
    const far = (upright ? (a.h ?? 50) * h : (a.w ?? 50) * w) / 100;
    const [end, back] = [upright ? h : w, a.shape === "bottom" || a.shape === "right"];
    const [from, to] = back ? [end, end - far] : [0, far];
    const run = upright
      ? ctx.createLinearGradient(0, from, 0, to)
      : ctx.createLinearGradient(from, 0, to, 0);
    run.addColorStop(0, "#000");
    run.addColorStop(1 - Math.max(0.01, soft / 100), "#000");
    run.addColorStop(1, "#0000");
    ctx.fillStyle = run;
    ctx.fillRect(0, 0, w, h);
  }
  const { data } = ctx.getImageData(0, 0, w, h);
  const plain = { w, h, data: Uint8Array.from({ length: w * h }, (_, i) => data[i * 4 + 3]!) };
  const made = fade > 0.5 ? feathered(plain, fade) : plain;
  return a.around ? inverted(made) : made;
}
