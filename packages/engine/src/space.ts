import type { NodeOf } from "@arture/schema";
import type { DocStore } from "./doc-store";
import { behind, type Ctx, hex, mix, overlap, pageColour } from "./ground";
import { contrast } from "./resolve";

// pale panels floating on the page with nothing in them or against them: places kept for
// something that never came
export function emptyBoxes(store: DocStore, page: NodeOf<"page">, order: string[], ctx?: Ctx) {
  const seen = order.map((id) => ({ n: store.get(id)!, ...store.absolute(id) }));
  return seen.flatMap(({ n, x, y }, z) => {
    if (n.type !== "rect" || !n.visible || n.rotation || n.blend || n.strokes?.length) return [];
    const fill = n.fills[0];
    const part = (n.w * n.h) / (page.w * page.h);
    if (fill?.t !== "solid" || part < 0.02 || part > 0.5) return [];
    if (x <= 1 || y <= 1 || x + n.w >= page.w - 1 || y + n.h >= page.h - 1) return [];
    const mid = { x: x + n.w / 2, y: y + n.h / 2 };
    const under = behind(store, order, z, mid.x, mid.y, pageColour(page, mid), ctx);
    const alpha = (Number.parseInt(fill.color.slice(7) || "ff", 16) / 255) * n.opacity;
    if (!under || contrast(mix(hex(fill.color), under, alpha), under) > 1.35) return [];
    const box = { x: x - 2, y: y - 2, w: n.w + 4, h: n.h + 4 };
    const used = seen.some(
      (o, i) =>
        i !== z &&
        o.n.visible &&
        !(i < z && o.n.w * o.n.h >= n.w * n.h) &&
        overlap(box, { x: o.x, y: o.y, w: Math.max(1, o.n.w), h: Math.max(1, o.n.h) }) > 0,
    );
    return used ? [] : [n];
  });
}

// the empty stretch above or below everything on the page, whichever is taller. space held between
// things is composition; finished layouts of every kind leave at most 0.28 of the height at an end
export function bareEnd(store: DocStore, page: NodeOf<"page">, order: string[]) {
  let [top, bottom] = [page.h, 0];
  for (const id of order) {
    const n = store.get(id)!;
    // a backdrop is not content, unless it is a picture
    const back = n.type !== "image" && n.w >= page.w * 0.9 && n.h >= page.h * 0.9;
    if (!n.visible || n.type === "group" || back) continue;
    const { y } = store.absolute(id);
    top = Math.min(top, y);
    bottom = Math.max(bottom, y + n.h);
  }
  return top > page.h - bottom ? { from: 0, to: top } : { from: bottom, to: page.h };
}
