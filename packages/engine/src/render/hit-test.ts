import type { DocStore } from "../doc-store";

export function hitTest(store: DocStore, pageId: string, x: number, y: number): string | null {
  const visit = (parentId: string, ox: number, oy: number): string | null => {
    const ids = store.childIds(parentId);
    for (let i = ids.length - 1; i >= 0; i--) {
      const n = store.get(ids[i]!)!;
      if (!n.visible) continue;
      const ax = ox + n.x;
      const ay = oy + n.y;
      if (n.type === "frame" || n.type === "group") {
        const inner = visit(n.id, ax, ay);
        if (inner) return n.type === "group" ? n.id : inner;
        // between its layers a group is not there
        if (n.type === "group") continue;
      }
      if (x >= ax && y >= ay && x <= ax + n.w && y <= ay + n.h) return n.id;
    }
    return null;
  };
  return visit(pageId, 0, 0);
}
