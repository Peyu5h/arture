import type { Engine } from "@arture/engine";
import { union } from "./snap";
import type { Viewport } from "./viewport";

export type Align = "left" | "center" | "right" | "top" | "middle" | "bottom";

const free = (engine: Engine) =>
  engine.selected.filter((id) => engine.store.has(id) && !engine.store.get(id)!.locked);

// one layer aligns to the page, several to their joint bounds
export function align(vp: Viewport, engine: Engine, pageId: string, how: Align) {
  const ids = free(engine);
  if (!ids.length) return;
  const side = how === "top" || how === "middle" || how === "bottom" ? { y: how } : { x: how };
  vp.apply(`Align ${how}`, [
    { op: "align", ids, to: ids.length === 1 ? pageId : "selection", ...side },
  ]);
}

// equal gaps between three or more layers, keeping the outer two in place
export function distribute(vp: Viewport, engine: Engine, axis: "x" | "y") {
  const ids = free(engine);
  if (ids.length < 3) return;
  vp.apply(axis === "x" ? "Distribute horizontally" : "Distribute vertically", [
    { op: "distribute", ids, axis },
  ]);
}

export function canGroup(engine: Engine) {
  const nodes = engine.selected.map((id) => engine.store.get(id));
  const parent = nodes[0]?.parentId;
  return nodes.length > 1 && nodes.every((n) => n && n.parentId === parent && !n.locked);
}

// wraps siblings in a group at the place of the topmost, keeping their look and order
export function group(vp: Viewport, engine: Engine) {
  if (!canGroup(engine)) return;
  const parent = engine.store.get(engine.selected[0]!)!.parentId!;
  const order = engine.store.childIds(parent).filter((id) => engine.selected.includes(id));
  const nodes = order.map((id) => engine.store.get(id)!);
  const b = union(nodes)!;
  const ops: unknown[] = [
    {
      op: "create",
      id: "tmp_g",
      type: "group",
      parentId: parent,
      at: { after: order[order.length - 1] },
      props: { name: "Group", x: b.x, y: b.y, w: b.w, h: b.h },
    },
  ];
  for (const n of nodes)
    ops.push(
      { op: "move", id: n.id, parentId: "tmp_g" },
      { op: "update", id: n.id, props: { x: n.x - b.x, y: n.y - b.y } },
    );
  const r = vp.apply("Group", ops);
  if (r.ids.tmp_g) engine.select([r.ids.tmp_g]);
}

export const canUngroup = (engine: Engine) =>
  engine.selected.some((id) => engine.store.get(id)?.type === "group");

export function ungroup(vp: Viewport, engine: Engine) {
  const ops: unknown[] = [];
  const kids: string[] = [];
  for (const id of engine.selected) {
    const g = engine.store.get(id);
    if (g?.type !== "group" || !g.parentId) continue;
    for (const c of engine.store.childIds(id)) {
      const n = engine.store.get(c)!;
      ops.push(
        { op: "move", id: c, parentId: g.parentId, at: { before: id } },
        { op: "update", id: c, props: { x: n.x + g.x, y: n.y + g.y } },
      );
      kids.push(c);
    }
    ops.push({ op: "delete", id });
  }
  if (!ops.length) return;
  vp.apply("Ungroup", ops);
  engine.select(kids);
}
