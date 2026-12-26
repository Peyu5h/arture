import type { Op } from "@arture/schema";
import type { DocStore } from "./doc-store";

type Box = { x: number; y: number; w: number; h: number };

// what makes each group as big as what is in it, so its frame is where people see it. nothing
// moves on the page
export function hugGroups(store: DocStore, pageId: string): Op[] {
  const next = new Map<string, Box>();
  const box = (id: string) => next.get(id) ?? (store.get(id) as Box);
  // the inner groups first
  for (const id of store.descendants(pageId).reverse()) {
    const g = store.get(id)!;
    const kids = store.childIds(id);
    // a turned one turns round the middle of its frame
    if (g.type !== "group" || g.rotation || !kids.length) continue;
    const boxes = kids.map(box);
    const [x, y] = [Math.min(...boxes.map((b) => b.x)), Math.min(...boxes.map((b) => b.y))];
    const w = Math.max(...boxes.map((b) => b.x + b.w)) - x;
    const h = Math.max(...boxes.map((b) => b.y + b.h)) - y;
    if ([x, y, w - g.w, h - g.h].every((d) => Math.abs(d) < 1)) continue;
    next.set(id, { x: g.x + x, y: g.y + y, w, h });
    for (const [i, kid] of kids.entries())
      next.set(kid, { ...boxes[i]!, x: boxes[i]!.x - x, y: boxes[i]!.y - y });
  }
  return [...next].map(([id, { x, y, w, h }]) => ({
    op: "update",
    id,
    props: store.get(id)!.type === "group" ? { x, y, w, h } : { x, y },
  }));
}
