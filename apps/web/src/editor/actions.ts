import type { Engine } from "@arture/engine";
import type { Node } from "@arture/schema";
import { createOps, roots, snapshot } from "./clipboard";
import type { Viewport } from "./viewport";

// copies each selected subtree 24px down-right in its own parent and selects the copies
export function duplicate(vp: Viewport, engine: Engine) {
  const ops: unknown[] = [];
  const tmp = roots(engine).flatMap((id) => {
    const n = engine.store.get(id);
    const s = snapshot(engine, id);
    return n?.parentId && s ? [createOps(s, n.parentId, ops, { x: n.x + 24, y: n.y + 24 })] : [];
  });
  if (!ops.length) return;
  const r = vp.apply("Duplicate", ops);
  engine.select(tmp.map((t) => r.ids[t]).filter((x): x is string => !!x));
}

export function reorder(
  vp: Viewport,
  engine: Engine,
  to: "forward" | "backward" | "front" | "back",
) {
  const label = {
    forward: "Bring forward",
    front: "Bring to front",
    backward: "Send backward",
    back: "Send to back",
  }[to];
  vp.apply(
    label,
    engine.selected.map((id) => ({ op: "reorder", id, to })),
  );
}

export const canFlip = (n?: Node) => n?.type === "image" || n?.type === "path";

// a layer's flip with one axis turned round; null when it is back as it was
export function turned(n: Node, axis: "x" | "y") {
  const now = ("flip" in n && n.flip) || "";
  return ["x", "y"].filter((a) => (a === axis) !== now.includes(a)).join("") || null;
}

export function flip(vp: Viewport, engine: Engine, axis: "x" | "y") {
  const nodes = engine.selected.flatMap((id) => engine.store.get(id) ?? []).filter(canFlip);
  vp.apply(
    axis === "x" ? "Flip horizontal" : "Flip vertical",
    nodes.map((n) => ({ op: "update", id: n.id, props: { flip: turned(n, axis) } })),
  );
}

export function remove(vp: Viewport, engine: Engine) {
  if (!engine.selected.length) return;
  vp.apply(
    "Delete",
    engine.selected.map((id) => ({ op: "delete", id })),
  );
  engine.select([]);
}
