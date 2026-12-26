import { type Clip, keyed, type Prop, type VisualClip, valueAt } from "@arture/video";
import { clipSize } from "@arture/video/media";
import type { Box } from "@/editor/geometry";
import { measure } from "../measure";
import { headIn } from "../playhead";
import type { Session } from "../session";

export interface Fit {
  w: number;
  h: number;
  // css pixels for one project pixel
  k: number;
}

// a clip's box on screen: its centre and size in css pixels from the frame's corner, and its turn
export interface Spot {
  x: number;
  y: number;
  w: number;
  h: number;
  turn: number;
}

// what a value is now, which is not what its plain one says once it has keys
export const valueNow = (session: Session, c: VisualClip, prop: Prop) =>
  valueAt(c, prop, headIn(session, c));
export const changed = (session: Session, c: Clip, props: Partial<Clip>) =>
  keyed(c, props, headIn(session, c));

export function spotOf(session: Session, c: VisualClip, fit: Fit): Spot {
  const cut = session.cut();
  const size = clipSize(measure(), c, cut.project, "asset" in c ? cut.assets[c.asset] : undefined);
  const now = (p: Prop) => valueNow(session, c, p);
  const k = now("scale") * fit.k;
  // words can be held by a side, so their middle is not where x and y are
  const off = turned(size.dx * k, size.dy * k, now("rotation"));
  return {
    x: fit.w / 2 + now("x") * fit.k + off.x,
    y: fit.h / 2 + now("y") * fit.k + off.y,
    w: size.w * k,
    h: size.h * k,
    turn: now("rotation"),
  };
}

export const RAD = Math.PI / 180;
export function turned(x: number, y: number, degrees: number) {
  const [cos, sin] = [Math.cos(degrees * RAD), Math.sin(degrees * RAD)];
  return { x: x * cos - y * sin, y: x * sin + y * cos };
}

// a place on a box: 0,0 is its centre and 1,1 its bottom right corner
export function placeOn(s: Spot, u: number, v: number, out = 0) {
  const p = turned((u * s.w) / 2 + Math.sign(u) * out, (v * s.h) / 2 + Math.sign(v) * out, s.turn);
  return { x: s.x + p.x, y: s.y + p.y };
}

export function inside(s: Spot, x: number, y: number) {
  const p = turned(x - s.x, y - s.y, -s.turn);
  return Math.abs(p.x) <= s.w / 2 && Math.abs(p.y) <= s.h / 2;
}

export function boundsOf(s: Spot): Box {
  const [cos, sin] = [Math.abs(Math.cos(s.turn * RAD)), Math.abs(Math.sin(s.turn * RAD))];
  const [w, h] = [s.w * cos + s.h * sin, s.w * sin + s.h * cos];
  return { x: s.x - w / 2, y: s.y - h / 2, w, h };
}

// nothing of `a` can be pressed while `b` lies over it
export function covers(b: Spot, a: Spot) {
  const [under, over] = [boundsOf(a), boundsOf(b)];
  return (
    under.x >= over.x - 2 &&
    under.y >= over.y - 2 &&
    under.x + under.w <= over.x + over.w + 2 &&
    under.y + under.h <= over.y + over.h + 2
  );
}

const CURSORS = ["ns-resize", "nesw-resize", "ew-resize", "nwse-resize"];
// for a handle that pulls towards u,v on a box that is turned
export const cursorOf = (u: number, v: number, turn: number) =>
  CURSORS[(Math.round((Math.atan2(v, u) / RAD + 90 + turn) / 45) + 8000) % 4]!;
