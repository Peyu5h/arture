import { isCutout, type Node, type Paint } from "@arture/schema";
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
  // how it is set, so words added next to it match
  font?: string;
  weight?: number;
  color?: string;
  // what paints a shape: its colour, the colours of its gradient, or else that of its line
  fill?: string | string[];
  stroke?: string | string[];
  curve?: number;
  locked?: true;
  cutout?: true;
  flip?: string;
  // how many layers of a drawing are left out
  layers?: number;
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
      const fill = "fills" in n && tint(n.fills[0]);
      const line = "strokes" in n && tint(n.strokes?.[0]?.paint);
      if (fill) item.fill = fill;
      else if (line) item.stroke = line;
      if (n.type === "text") {
        item.text = n.runs
          .map((r) => r.text)
          .join("")
          .slice(0, 80);
        const main = n.runs.reduce((a, r) => (r.size > a.size ? r : a));
        Object.assign(item, {
          size: main.size,
          font: main.font,
          weight: main.weight,
          color: main.color,
        });
        if (n.curve) item.curve = n.curve;
      }
      out.push(item);
      walk(id, level + 1);
    }
  };
  walk(rootId, 0);
  return out;
}

// a page of many layers read in short: a drawing without words or pictures counts as one layer,
// unless something in it is needed by its id
export function folded(items: OutlineItem[], keep: ReadonlySet<string>, most = 40) {
  if (items.length <= most) return items;
  const parts = new Map<string | null, OutlineItem[]>();
  for (const i of items) parts.set(i.parent, [...(parts.get(i.parent) ?? []), i]);
  const inside = (id: string): OutlineItem[] =>
    (parts.get(id) ?? []).flatMap((i) => [i, ...inside(i.id)]);
  const gone = new Set<string>();
  return items.flatMap((i) => {
    if (gone.has(i.id)) return [];
    const all = i.type === "group" ? inside(i.id) : [];
    if (!all.length || all.some((x) => x.type === "text" || x.type === "image" || keep.has(x.id)))
      return [i];
    for (const x of all) gone.add(x.id);
    return [{ ...i, layers: all.length }];
  });
}

function tint(p?: Paint) {
  if (!p || p.t === "image") return;
  return p.t === "solid" ? p.color : p.stops.map((s) => s.c);
}

function round(v: number) {
  return Math.round(v * 10) / 10;
}
