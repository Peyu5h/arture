import type { Engine } from "@arture/engine";
import { isCutout, type Node } from "@arture/schema";
import { type Inked, quote } from "./collide";

const SIDES = ["left", "right", "top", "bottom"] as const;
// of the height of the letters: the least room between them and an edge, on each side
const WITHIN = [0.35, 0.35, 0.2, 0.2];
const BESIDE = [0.15, 0.15, 0.15, 0.15];
// of the short side of the page: huge letters need no more room than letters this tall
const TALL = 0.08;

// panels and photos with straight edges that can be seen
function straight(n: Node) {
  if (!n.visible || n.rotation || n.opacity < 0.9 || n.blend) return false;
  if (n.type === "image") return !n.mask && !isCutout(n);
  const fill = n.type === "rect" && n.fills[0];
  return !!fill && fill.t === "solid" && fill.color.length === 7;
}

// type that all but touches the edge of the box it is in, or of a photo or panel beside it. type
// laid across an edge is meant to be there
export function jammed(engine: Engine, pageId: string, inked: Inked[]) {
  const page = engine.store.get(pageId);
  if (!page) return [];
  const order = engine.store.descendants(pageId);
  const boxes = order.flatMap((id, z) => {
    const n = engine.store.get(id)!;
    const { x, y } = engine.store.absolute(id);
    return straight(n) ? [{ n, z, l: x, r: x + n.w, t: y, b: y + n.h }] : [];
  });
  return inked.flatMap(({ n, x: [l = 0, r = 0], y: [t = 0, b = 0] }) => {
    if (n.rotation) return [];
    const tall = Math.min(b - t, Math.min(page.w, page.h) * TALL, ...n.runs.map((x) => x.size));
    const z = order.indexOf(n.id);
    const inside = boxes.findLast((x) => x.z < z && l >= x.l && r <= x.r && t >= x.t && b <= x.b);
    const tight = (rooms: number[], share: number[]) =>
      SIDES.find((_, i) => rooms[i]! >= 0 && rooms[i]! < tall * share[i]!);
    const tell = (box: Node, side: (typeof SIDES)[number]) => ({
      id: n.id,
      severity: "error" as const,
      message: `${quote(n)} is jammed against the ${side} edge of ${box.name ?? box.type}; give it room`,
    });
    // a box that runs off the page has no edge to touch there
    const seen = (at: number, end: number) => at > 1 && at < end - 1;
    const within =
      inside &&
      tight(
        [
          seen(inside.l, page.w) ? l - inside.l : -1,
          seen(inside.r, page.w) ? inside.r - r : -1,
          seen(inside.t, page.h) ? t - inside.t : -1,
          seen(inside.b, page.h) ? inside.b - b : -1,
        ],
        WITHIN,
      );
    if (within) return [tell(inside.n, within)];
    // edges under the box the type is in cannot be seen
    for (const x of boxes.filter((x) => x.z > (inside?.z ?? -1))) {
      const level = Math.min(b, x.b) - Math.max(t, x.t) > (b - t) / 2;
      const above = Math.min(r, x.r) - Math.max(l, x.l) > (r - l) / 2;
      const side = tight(
        [level ? x.l - r : -1, level ? l - x.r : -1, above ? x.t - b : -1, above ? t - x.b : -1],
        BESIDE,
      );
      if (side) return [tell(x.n, side)];
    }
    return [];
  });
}
