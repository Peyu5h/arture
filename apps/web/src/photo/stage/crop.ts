import { type Box, type Cut, filled, type Size, type Spot } from "@arture/photo";
import { drag } from "@/video/timeline/drag";
import type { Session } from "../session";
import { type Pull, ratioOf } from "./geometry";

const NEAR = 8;
const LEAST = 8;
type Press = { clientX: number; clientY: number };

// the largest box of a shape inside another one, round the same middle
export function shaped(box: Box, ratio: number): Box {
  const w = Math.min(box.w, box.h * ratio);
  const h = w / ratio;
  return { x: box.x + (box.w - w) / 2, y: box.y + (box.h - h) / 2, w, h };
}

// one side or corner pulled to a spot. an edge of the picture nearby is met
export function resized(
  box: Box,
  [u, v]: Pull,
  to: Spot,
  ratio: number | null,
  size: Size,
  near: number,
): Box {
  const meet = (n: number, edge: number) => (Math.abs(n - edge) < near ? edge : n);
  const x = meet(meet(to.x, 0), size.w);
  const y = meet(meet(to.y, 0), size.h);
  let w = u ? Math.max(LEAST, u > 0 ? x - box.x : box.x + box.w - x) : box.w;
  let h = v ? Math.max(LEAST, v > 0 ? y - box.y : box.y + box.h - y) : box.h;
  if (ratio) {
    const wide = !v || (u !== 0 && w / box.w > h / box.h);
    if (wide) h = w / ratio;
    else w = h * ratio;
  }
  return {
    x: u < 0 ? box.x + box.w - w : u ? box.x : box.x + (box.w - w) / 2,
    y: v < 0 ? box.y + box.h - h : v ? box.y : box.y + (box.h - h) / 2,
    ...{ w, h },
  };
}

export function moved(box: Box, dx: number, dy: number, size: Size, near: number): Box {
  const meet = (at: number, w: number, room: number) =>
    Math.abs(at) < near ? 0 : Math.abs(at + w - room) < near ? room - w : at;
  return { ...box, x: meet(box.x + dx, box.w, size.w), y: meet(box.y + dy, box.h, size.h) };
}

// follows a press on the box; null is the box itself
export function pullCut(s: Session, by: Pull | null, e: Press) {
  const { cut } = s;
  if (!cut) return;
  const { size } = s.photo;
  const { zoom } = s.camera;
  const ratio = ratioOf(cut.shape, size);
  const from = {
    x: cut.box.x + (by && by[0] > 0 ? cut.box.w : 0),
    y: cut.box.y + (by && by[1] > 0 ? cut.box.h : 0),
  };
  drag(e, {
    move(ev) {
      const [dx, dy] = [(ev.clientX - e.clientX) / zoom, (ev.clientY - e.clientY) / zoom];
      const near = ev.ctrlKey || ev.metaKey ? 0 : NEAR / zoom;
      s.setCut({
        box: by
          ? resized(cut.box, by, { x: from.x + dx, y: from.y + dy }, ratio, size, near)
          : moved(cut.box, dx, dy, size, near),
      });
    },
    end: (ok) => !ok && s.setCut(cut),
  });
}

// `from` is the box before it was made smaller for the turn
export const straightened = (from: Box, turn: number, size: Size): Cut =>
  filled({ box: from, turn }, size);
