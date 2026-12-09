import { compareOrder, type Node } from "@arture/schema";
import type * as Y from "yjs";

type Listener = (changed: ReadonlySet<string>) => void;

export function nodesMap(ydoc: Y.Doc) {
  return ydoc.getMap<Y.Map<unknown>>("nodes");
}

function toNode(m: Y.Map<unknown>) {
  return Object.fromEntries(m.entries()) as Node;
}

export class DocStore {
  private nodes = new Map<string, Node>();
  private children: Map<string | null, string[]> | null = null;
  private listeners = new Set<Listener>();
  version = 0;

  constructor(readonly ydoc: Y.Doc) {
    const ymap = nodesMap(ydoc);
    for (const [id, m] of ymap) this.nodes.set(id, toNode(m));
    ymap.observeDeep((events) => this.onChange(events, ymap));
  }

  private onChange(events: Y.YEvent<Y.AbstractType<unknown>>[], ymap: Y.Map<Y.Map<unknown>>) {
    const changed = new Set<string>();
    for (const e of events) {
      if (e.target === ymap)
        for (const key of (e as Y.YMapEvent<unknown>).keysChanged) changed.add(key);
      else if (typeof e.path[0] === "string") changed.add(e.path[0]);
    }
    for (const id of changed) {
      const m = ymap.get(id);
      if (m) this.nodes.set(id, toNode(m));
      else this.nodes.delete(id);
    }
    this.children = null;
    this.version++;
    for (const l of this.listeners) l(changed);
  }

  refresh(id: string) {
    const m = nodesMap(this.ydoc).get(id);
    if (m) this.nodes.set(id, toNode(m));
    else this.nodes.delete(id);
    this.children = null;
  }

  get(id: string) {
    return this.nodes.get(id);
  }

  has(id: string) {
    return this.nodes.has(id);
  }

  all() {
    return this.nodes.values();
  }

  childIds(parentId: string | null) {
    if (!this.children) this.children = this.buildChildren();
    return this.children.get(parentId) ?? [];
  }

  pages() {
    return this.childIds(null)
      .map((id) => this.nodes.get(id)!)
      .filter((n) => n.type === "page");
  }

  descendants(id: string, out: string[] = []) {
    for (const child of this.childIds(id)) {
      out.push(child);
      this.descendants(child, out);
    }
    return out;
  }

  isAncestor(ancestor: string, id: string) {
    let cur = this.nodes.get(id)?.parentId ?? null;
    while (cur) {
      if (cur === ancestor) return true;
      cur = this.nodes.get(cur)?.parentId ?? null;
    }
    return false;
  }

  absolute(id: string) {
    let x = 0;
    let y = 0;
    let cur = this.nodes.get(id);
    while (cur && cur.type !== "page") {
      x += cur.x;
      y += cur.y;
      cur = cur.parentId ? this.nodes.get(cur.parentId) : undefined;
    }
    return { x, y, page: cur };
  }

  subscribe(listener: Listener) {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  private buildChildren() {
    const map = new Map<string | null, Node[]>();
    for (const n of this.nodes.values()) {
      const list = map.get(n.parentId) ?? [];
      list.push(n);
      map.set(n.parentId, list);
    }
    const out = new Map<string | null, string[]>();
    for (const [parent, list] of map)
      out.set(
        parent,
        list.sort(compareOrder).map((n) => n.id),
      );
    return out;
  }
}
