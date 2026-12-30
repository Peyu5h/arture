import {
  type Box,
  boundsOf,
  canMove,
  change,
  cornersOf,
  holds,
  type Layer,
  type Place,
  pulled,
  type Spot,
  spun,
} from "@arture/photo";
import { snapBox } from "@/editor/snap";
import { drag } from "@/video/timeline/drag";
import { widened } from "../node/edit";
import { isNode, isText } from "../node/make";
import type { Session } from "../session";
import { degrees, type Pull } from "./geometry";

const NEAR = 6;
export type Guides = { x?: number | undefined; y?: number | undefined };
type Press = { clientX: number; clientY: number };
// where a press is on the picture
export type Locate = (e: Press) => Spot;

const placeOf = ({ x, y, w, h, rotation }: Place) => ({ x, y, w, h, rotation });

// shows every step and writes the last one as one edit
function follow(
  s: Session,
  l: Layer,
  e: Press,
  step: (ev: PointerEvent) => Place,
  end?: () => void,
  whole: (p: Place) => Partial<Layer> = placeOf,
) {
  let now: Place = l;
  return drag(e, {
    move(ev) {
      now = step(ev);
      s.try(l.id, whole(now));
    },
    end(ok) {
      end?.();
      s.try(null);
      if (ok) change(s.photo, l.id, whole(now));
      else s.changed();
    },
    ...(end && { click: end }),
  });
}

// the topmost layer that shows something at this spot
export function layerAt(s: Session, spot: Spot): Layer | undefined {
  return s.photo.layers.findLast((l) => {
    if (!canMove({ ...l, locked: false } as Layer) || !holds(l, spot)) return false;
    // between the letters is on the words too
    if (isText(l)) return true;
    const px = s.renderer?.alone({ x: spot.x, y: spot.y, zoom: 1, w: 1, h: 1 }, l.id);
    return !!px && px[3]! > 8;
  });
}

function lines(s: Session, but: string): Box[] {
  const { w, h } = s.photo.size;
  const others = s.photo.layers.filter(
    (l) => l.id !== but && canMove({ ...l, locked: false } as Layer),
  );
  return [{ x: 0, y: 0, w, h }, ...others.map((l) => boundsOf(cornersOf(l)))];
}

export function carry(s: Session, l: Layer, e: Press, guide: (g: Guides | null) => void) {
  const box = boundsOf(cornersOf(l));
  const targets = lines(s, l.id);
  const { zoom } = s.camera;
  const step = (ev: PointerEvent): Place => {
    let [dx, dy] = [(ev.clientX - e.clientX) / zoom, (ev.clientY - e.clientY) / zoom];
    if (ev.shiftKey) [dx, dy] = Math.abs(dx) > Math.abs(dy) ? [dx, 0] : [0, dy];
    const free = ev.ctrlKey || ev.metaKey;
    const met = free
      ? null
      : snapBox({ ...box, x: box.x + dx, y: box.y + dy }, targets, NEAR / zoom);
    guide({ x: met?.vx, y: met?.hy });
    // whole px keep a picture as sharp as it is
    const to = (v: number) => (l.rotation % 90 ? v : Math.round(v));
    return { ...l, x: to(l.x + dx + (met?.dx ?? 0)), y: to(l.y + dy + (met?.dy ?? 0)) };
  };
  return follow(s, l, e, step, () => guide(null));
}

export function pull(s: Session, l: Layer, by: Pull, e: Press, at: Locate) {
  // pictures and words keep their shape at a corner, others when shift is held
  const keeps = l.type !== "node" || l.node.type === "text";
  const corner = !!by[0] && !!by[1];
  // shapes and lines of words get another size; everything else is stretched, and so is what has
  // a mask, which has to stay where it is on it
  const own = isNode(l) && !s.photo.mask(l.id) ? l : null;
  const whole = (p: Place): Partial<Layer> => {
    if (own && !isText(own)) return { ...placeOf(p), size: [p.w, p.h] };
    const wide = own && !by[1] && widened(own, p.w);
    if (!wide) return placeOf(p);
    // what lies across from the side that is pulled stays, and so does the top
    const [x, y] = [p.x + p.w / 2, p.y + p.h / 2];
    const t = (l.rotation * Math.PI) / 180;
    const down = (wide.h! - p.h) / 2;
    const m = { x: x - down * Math.sin(t), y: y + down * Math.cos(t) };
    return { ...wide, x: m.x - p.w / 2, y: m.y - wide.h! / 2 };
  };
  const step = (ev: PointerEvent) =>
    pulled(l, by, at(ev), { even: corner && keeps !== ev.shiftKey, middle: ev.altKey });
  follow(s, l, e, step, undefined, whole);
}

export function turnBy(s: Session, l: Layer, e: Press, at: Locate) {
  const middle = { x: l.x + l.w / 2, y: l.y + l.h / 2 };
  const start = degrees(middle, at(e));
  follow(s, l, e, (ev) => {
    let to = l.rotation + degrees(middle, at(ev)) - start;
    const quarter = Math.round(to / 45) * 45;
    if (ev.shiftKey) to = Math.round(to / 15) * 15;
    else if (Math.abs(to - quarter) < 2) to = quarter;
    return spun(l, Math.round(to * 10) / 10);
  });
}
