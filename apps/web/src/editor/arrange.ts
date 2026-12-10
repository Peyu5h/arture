import type { Engine } from "@arture/engine";
import type { Node } from "@arture/schema";
import type { Box } from "./geometry";
import { union } from "./snap";
import type { Viewport } from "./viewport";

export type Align = "left" | "center" | "right" | "top" | "middle" | "bottom";
type Item = Box & { n: Node };

// selected, unlocked nodes with their page-space boxes
function items(engine: Engine): Item[] {
  return engine.selected.flatMap((id) => {
    const n = engine.store.get(id);
    if (!n || n.locked) return [];
    const a = engine.store.absolute(id);
    return [{ n, x: a.x, y: a.y, w: n.w, h: n.h }];
  });
}

// moves a node so its page-space box starts at x, y
const to = (b: Item, x: number, y: number) => ({
  op: "update",
  id: b.n.id,
  props: { x: Math.round(b.n.x + x - b.x), y: Math.round(b.n.y + y - b.y) },
});

// one layer aligns to the page, several to their joint bounds
export function align(vp: Viewport, engine: Engine, pageId: string, how: Align) {
  const list = items(engine);
  const page = engine.store.get(pageId);
  if (!list.length || !page) return;
  const t = list.length === 1 ? { x: 0, y: 0, w: page.w, h: page.h } : union(list)!;
  vp.apply(
    `Align ${how}`,
    list.map((b) => {
      const x = { left: t.x, center: t.x + (t.w - b.w) / 2, right: t.x + t.w - b.w }[how as "left"];
      const y = { top: t.y, middle: t.y + (t.h - b.h) / 2, bottom: t.y + t.h - b.h }[how as "top"];
      return to(b, x ?? b.x, y ?? b.y);
    }),
  );
}

// equal gaps between three or more layers, keeping the outer two in place
export function distribute(vp: Viewport, engine: Engine, axis: "x" | "y") {
  const list = items(engine);
  if (list.length < 3) return;
  const size = axis === "x" ? "w" : "h";
  list.sort((a, b) => a[axis] - b[axis]);
  const first = list[0]!;
  const last = list[list.length - 1]!;
  const used = list.reduce((s, b) => s + b[size], 0);
  const gap = (last[axis] + last[size] - first[axis] - used) / (list.length - 1);
  let at = first[axis];
  vp.apply(
    axis === "x" ? "Distribute horizontally" : "Distribute vertically",
    list.map((b) => {
      const op = axis === "x" ? to(b, at, b.y) : to(b, b.x, at);
      at += b[size] + gap;
      return op;
    }),
  );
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
