import type { Engine } from "@arture/engine";
import type { Viewport } from "./viewport";

const SKIP = new Set(["id", "parentId", "index", "type"]);

// copies each selected subtree 24px down-right and selects the copies
export function duplicate(vp: Viewport, engine: Engine) {
  const ops: unknown[] = [];
  const roots: string[] = [];
  let n = 0;
  const copy = (id: string, parent: string, top: boolean) => {
    const node = engine.store.get(id);
    if (!node) return;
    const tmp = `tmp_${++n}`;
    const props: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(node)) if (!SKIP.has(k)) props[k] = v;
    if (top) {
      props.x = node.x + 24;
      props.y = node.y + 24;
      roots.push(tmp);
    }
    ops.push({ op: "create", id: tmp, type: node.type, parentId: parent, props });
    for (const c of engine.store.childIds(id)) copy(c, tmp, false);
  };
  // a child whose frame is also selected is copied with the frame, not twice
  const sel = engine.selected;
  for (const id of sel) {
    const node = engine.store.get(id);
    if (node?.parentId && !sel.some((a) => a !== id && engine.store.isAncestor(a, id)))
      copy(id, node.parentId, true);
  }
  if (!ops.length) return;
  const r = vp.apply("Duplicate", ops);
  engine.select(roots.map((t) => r.ids[t]).filter((x): x is string => !!x));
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
