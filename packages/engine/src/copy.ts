import type { DocStore } from "./doc-store";

const SKIP = new Set(["id", "parentId", "index", "type"]);
type Create = {
  op: "create";
  id: string;
  type: string;
  parentId: string;
  props: Record<string, unknown>;
};

// create ops that rebuild everything under `fromId` beneath `toId`, possibly in another document
export function copyOps(store: DocStore, fromId: string, toId: string): Create[] {
  const ops: Create[] = [];
  const walk = (src: string, parent: string) => {
    for (const id of store.childIds(src)) {
      const n = store.get(id);
      if (!n) continue;
      const tmp = `tmp_${ops.length + 1}`;
      const props: Record<string, unknown> = {};
      for (const [k, v] of Object.entries(n)) if (!SKIP.has(k)) props[k] = v;
      ops.push({ op: "create", id: tmp, type: n.type, parentId: parent, props });
      walk(id, tmp);
    }
  };
  walk(fromId, toId);
  return ops;
}
