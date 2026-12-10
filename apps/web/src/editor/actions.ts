import type { Engine } from "@arture/engine";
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

export function remove(vp: Viewport, engine: Engine) {
  if (!engine.selected.length) return;
  vp.apply(
    "Delete",
    engine.selected.map((id) => ({ op: "delete", id })),
  );
  engine.select([]);
}
