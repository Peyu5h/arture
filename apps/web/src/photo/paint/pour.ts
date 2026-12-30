import { alike, type How, type Spot } from "@arture/photo";
import { Painter } from "@arture/photo/render";
import { toast } from "@arture/ui";
import { drag } from "@/video/timeline/drag";
import { join, rasterSize } from "../choose/shapes";
import { render } from "../export/render";
import type { Session } from "../session";
import type { Locate } from "../stage/move";
import { keep, leave, surface, tintOf } from "./stroke";

// everything that is seen, as px that can be looked at
export async function looked(s: Session) {
  const { k: scale } = rasterSize(s.photo.size);
  const canvas = await render(s, scale);
  const { width: cw, height: ch } = canvas;
  const { data } = canvas.getContext("2d")!.getImageData(0, 0, cw, ch);
  return { scale, px: { w: cw, h: ch, data } };
}
export const onPicture = (s: Session, { x, y }: Spot) =>
  x >= 0 && y >= 0 && x < s.photo.size.w && y < s.photo.size.h;

// fills what looks like the spot that was pressed
export async function pour(s: Session, spot: Spot) {
  if (!s.renderer || !onPicture(s, spot)) return;
  const { px, scale } = await looked(s);
  const { tolerance, touching } = s.wand;
  const where = alike(px, spot.x * scale, spot.y * scale, tolerance, touching);
  fill(s, where);
}

// chooses what looks like the spot that was pressed
export async function wand(s: Session, spot: Spot, how: How) {
  if (!s.renderer || !onPicture(s, spot)) return;
  const { px, scale } = await looked(s);
  const { tolerance, touching } = s.wand;
  join(s, alike(px, spot.x * scale, spot.y * scale, tolerance, touching), how);
}

// one colour over a raster, a selection or everything
export function fill(s: Session, where: Parameters<Painter["fill"]>[0], hex = s.colors[0]) {
  const on = surface(s, "paint");
  if (!on || !s.renderer) return;
  const painter = new Painter(s.renderer, on.layer, on.side, s.chosen);
  const amount = s.brushes.bucket.opacity / 100;
  painter.paint(painter.fill(where), { mode: "paint", amount, color: tintOf(s, on.side, hex) });
  keep(s, painter, on);
}
// takes away what is chosen
export function clear(s: Session) {
  const on = surface(s, "erase");
  if (!on || !s.renderer) return;
  const painter = new Painter(s.renderer, on.layer, on.side, s.chosen);
  painter.paint(painter.fill(null), { mode: "erase", amount: 1 });
  keep(s, painter, on);
}

// a run from one colour to the other, along the way that is dragged
export function gradient(s: Session, e: PointerEvent, at: Locate) {
  const on = surface(s, "paint");
  if (!on || !s.renderer) return;
  const painter = new Painter(s.renderer, on.layer, on.side, s.chosen);
  const all = painter.fill(null);
  const a = at(e);
  const { round, fades } = s.run;
  const [front, back] = s.colors;
  const color = tintOf(s, on.side, front);
  const to = fades ? tintOf(s, on.side, front, 0) : tintOf(s, on.side, back);
  return drag(e, {
    move(ev) {
      let b = at(ev);
      if (ev.shiftKey) {
        // straight, or halfway between
        const step = Math.PI / 4;
        const far = Math.hypot(b.x - a.x, b.y - a.y);
        const t = Math.round(Math.atan2(b.y - a.y, b.x - a.x) / step) * step;
        b = { x: a.x + Math.cos(t) * far, y: a.y + Math.sin(t) * far };
      }
      const amount = s.brushes.gradient.opacity / 100;
      painter.paint(all, { mode: "run", amount, color, run: { a, b, to, round } });
      s.redraw();
    },
    end: (ok) => (ok ? keep(s, painter, on) : leave(s, painter, on)),
    click() {
      leave(s, painter, on);
      toast("Drag to lay the gradient", { description: "It runs along the way you drag." });
    },
  });
}
