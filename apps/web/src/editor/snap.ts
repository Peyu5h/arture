import type { Engine } from "@arture/engine";
import { type Box, nodeBox } from "./geometry";

const stops = (a: number, size: number) => [a, a + size / 2, a + size];

// nudges a moving box so an edge or centre lines up with a target's; returns the lines it met
export function snapBox(box: Box, targets: readonly Box[], tol: number) {
  const axis = (pos: number, size: number, other: (t: Box) => number[]) => {
    let best = { d: tol + 1, at: 0 };
    for (const t of targets)
      for (const line of other(t))
        for (const mine of stops(pos, size)) {
          const d = line - mine;
          if (Math.abs(d) < Math.abs(best.d)) best = { d, at: line };
        }
    return Math.abs(best.d) <= tol ? best : null;
  };
  const x = axis(box.x, box.w, (t) => stops(t.x, t.w));
  const y = axis(box.y, box.h, (t) => stops(t.y, t.h));
  return { dx: x?.d ?? 0, dy: y?.d ?? 0, vx: x?.at, hy: y?.at };
}

export function union(boxes: Iterable<Box>): Box | null {
  let r: Box | null = null;
  for (const b of boxes) {
    if (!r) r = { ...b };
    else {
      const x = Math.min(r.x, b.x);
      const y = Math.min(r.y, b.y);
      r = { x, y, w: Math.max(r.x + r.w, b.x + b.w) - x, h: Math.max(r.y + r.h, b.y + b.h) - y };
    }
  }
  return r;
}

// the page and its other visible top level layers
export function snapTargets(store: Engine["store"], pageId: string, moving: Map<string, Box>) {
  const page = store.get(pageId);
  const out: Box[] = page ? [{ x: 0, y: 0, w: page.w, h: page.h }] : [];
  for (const id of store.childIds(pageId)) {
    const n = store.get(id);
    if (n?.visible && !moving.has(id)) out.push(nodeBox(n));
  }
  return out;
}

// snaps a moving set of top level layers to the page and their siblings; alt turns it off
export function snapMove(
  store: Engine["store"],
  pageId: string,
  start: Map<string, Box>,
  dx: number,
  dy: number,
  zoom: number,
  off: boolean,
) {
  const moved = union(start.values());
  const top = [...start.keys()].every((id) => store.get(id)?.parentId === pageId);
  const s =
    moved && top && !off
      ? snapBox(
          { ...moved, x: moved.x + dx, y: moved.y + dy },
          snapTargets(store, pageId, start),
          6 / zoom,
        )
      : { dx: 0, dy: 0, vx: undefined, hy: undefined };
  return { fx: dx + Math.round(s.dx), fy: dy + Math.round(s.dy), guides: { x: s.vx, y: s.hy } };
}
