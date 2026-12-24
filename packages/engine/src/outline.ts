import { isCutout, type Node } from "@arture/schema";
import type { DocStore } from "./doc-store";

export interface OutlineItem {
  id: string;
  type: Node["type"];
  parent: string | null;
  box: [number, number, number, number];
  name?: string;
  role?: string;
  text?: string;
  // largest font size of a text layer, so "make it smaller" has a number to change
  size?: number;
  locked?: true;
  cutout?: true;
  flip?: string;
}

export function outline(store: DocStore, rootId: string | null = null, depth = 4): OutlineItem[] {
  const out: OutlineItem[] = [];
  const walk = (parent: string | null, level: number) => {
    if (level > depth) return;
    for (const id of store.childIds(parent)) {
      const n = store.get(id)!;
      const item: OutlineItem = {
        id,
        type: n.type,
        parent: n.parentId,
        box: [round(n.x), round(n.y), round(n.w), round(n.h)],
      };
      if (n.name) item.name = n.name;
      if (n.role) item.role = n.role;
      if (n.locked) item.locked = true;
      if (isCutout(n)) item.cutout = true;
      if ("flip" in n && n.flip) item.flip = n.flip;
      if (n.type === "text") {
        item.text = n.runs
          .map((r) => r.text)
          .join("")
          .slice(0, 80);
        item.size = Math.max(...n.runs.map((r) => r.size));
      }
      out.push(item);
      walk(id, level + 1);
    }
  };
  walk(rootId, 0);
  return out;
}

function round(v: number) {
  return Math.round(v * 10) / 10;
}
