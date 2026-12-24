import { indexBetween, type Node, type NodeOf, newId, type Position } from "@arture/schema";
import * as Y from "yjs";
import { DocStore, nodesMap } from "./doc-store";
import { History, LOCAL } from "./history";

export type Origin = typeof LOCAL | "ai" | "migration";

export class Engine {
  readonly store: DocStore;
  readonly history: History;
  private selection: readonly string[] = [];
  private selectionListeners = new Set<() => void>();

  // replaceable so evals can replay recorded edits against the same ids
  newId: () => string = newId;

  constructor(readonly ydoc: Y.Doc = new Y.Doc()) {
    this.store = new DocStore(ydoc);
    this.history = new History(
      ydoc,
      () => this.selection,
      (ids) => this.select(ids),
      (id) => this.store.has(id),
    );
  }

  transact(fn: () => void, origin: Origin = LOCAL) {
    this.ydoc.transact(fn, origin);
  }

  get selected() {
    return this.selection;
  }

  select(ids: readonly string[]) {
    this.selection = ids;
    for (const l of this.selectionListeners) l();
  }

  onSelect(listener: () => void) {
    this.selectionListeners.add(listener);
    return () => this.selectionListeners.delete(listener);
  }

  indexFor(parentId: string | null, at: Position = "last") {
    const ids = this.store.childIds(parentId);
    const idx = (id: string | undefined) => (id ? this.store.get(id)!.index : null);
    if (at === "first") return indexBetween(null, idx(ids[0]));
    if (at === "last") return indexBetween(idx(ids[ids.length - 1]), null);
    const anchor = "after" in at ? at.after : at.before;
    const pos = ids.indexOf(anchor);
    if (pos < 0) return indexBetween(idx(ids[ids.length - 1]), null);
    return "after" in at
      ? indexBetween(idx(anchor), idx(ids[pos + 1]))
      : indexBetween(idx(ids[pos - 1]), idx(anchor));
  }

  writeNode(node: Node) {
    nodesMap(this.ydoc).set(node.id, new Y.Map(Object.entries(node)));
    this.store.refresh(node.id);
  }

  patchNode(id: string, patch: Record<string, unknown>) {
    const m = nodesMap(this.ydoc).get(id);
    if (!m) return;
    for (const [k, v] of Object.entries(patch)) {
      if (k === "id" || k === "type") continue;
      if (v === undefined || v === null) m.delete(k);
      else m.set(k, v);
    }
    this.store.refresh(id);
  }

  removeNode(id: string) {
    const ymap = nodesMap(this.ydoc);
    const gone = [...this.store.descendants(id), id];
    for (const child of gone) ymap.delete(child);
    for (const child of gone) this.store.refresh(child);
  }

  addPage(
    w: number,
    h: number,
    background: NodeOf<"page">["background"] = "#ffffff",
    after?: string,
  ) {
    const id = this.newId();
    this.transact(() =>
      this.writeNode({
        id,
        type: "page",
        parentId: null,
        index: this.indexFor(null, after ? { after } : "last"),
        x: 0,
        y: 0,
        w,
        h,
        rotation: 0,
        opacity: 1,
        visible: true,
        locked: false,
        sizingW: "fixed",
        sizingH: "fixed",
        background,
      }),
    );
    return id;
  }

  // copies a page and its tree after it, or after another page, with fresh ids
  duplicatePage(id: string, after = id) {
    const page = this.store.get(id);
    if (page?.type !== "page") return null;
    const ids = new Map([[id, this.newId()]]);
    this.transact(() => {
      this.writeNode({ ...page, id: ids.get(id)!, index: this.indexFor(null, { after }) });
      for (const d of this.store.descendants(id)) {
        const n = this.store.get(d)!;
        ids.set(d, this.newId());
        this.writeNode({ ...n, id: ids.get(d)!, parentId: ids.get(n.parentId!)! });
      }
    });
    return ids.get(id)!;
  }

  removePage(id: string) {
    if (this.store.get(id)?.type !== "page" || this.store.pages().length < 2) return false;
    this.transact(() => this.removeNode(id));
    return true;
  }
}
