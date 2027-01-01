import { History, LOCAL, nodesMap, type Origin } from "@arture/engine";
import { indexBetween, newId, type Position } from "@arture/schema";
import * as Y from "yjs";
import { type Item, PROJECT_ID, Project, type TrackKind } from "./schema";
import { TimelineStore } from "./store";

// the document plus its undo history and selection; writes go through applyOps
export class Timeline {
  readonly store: TimelineStore;
  readonly history: History;
  private selection: readonly string[] = [];
  private selectionListeners = new Set<() => void>();

  newId: () => string = newId;

  constructor(readonly ydoc: Y.Doc = new Y.Doc()) {
    this.store = new TimelineStore(ydoc);
    this.history = new History(
      ydoc,
      () => this.selection,
      (ids) => this.select(ids),
      (id) => this.store.has(id),
    );
  }

  // fixed ids, so two devices opening the same new project agree
  seed(w: number, h: number) {
    if (this.store.has(PROJECT_ID)) return;
    this.transact(() => {
      this.write(Project.parse({ id: PROJECT_ID, type: "project", w, h }));
      const track = (id: string, kind: TrackKind, index: string) =>
        this.write({ id, type: "track", kind, index, muted: false, hidden: false });
      const first = indexBetween(null, null);
      track("audio-1", "audio", first);
      track("video-1", "visual", indexBetween(first, null));
    }, "migration");
  }

  // the same edit on its own, to try something out on
  copy() {
    const ydoc = new Y.Doc();
    Y.applyUpdate(ydoc, Y.encodeStateAsUpdate(this.ydoc));
    return new Timeline(ydoc);
  }

  transact(fn: () => void, origin: Origin = LOCAL) {
    this.ydoc.transact(fn, origin);
  }

  get selected() {
    return this.selection;
  }

  select(asked: readonly string[]) {
    // what is on a locked track is only looked at
    const ids = asked.filter((id) => !this.store.isLocked(id));
    if (ids.length === this.selection.length && ids.every((id, i) => id === this.selection[i]))
      return;
    this.selection = ids;
    for (const l of this.selectionListeners) l();
  }

  onSelect(listener: () => void) {
    this.selectionListeners.add(listener);
    return () => {
      this.selectionListeners.delete(listener);
    };
  }

  // tracks share one order, so a position is resolved against all but the captions, always in front
  indexFor(at: Position = "last", moving?: string) {
    const tracks = this.store.tracks().filter((t) => t.id !== moving && t.kind !== "caption");
    const idx = (i: number) => tracks[i]?.index ?? null;
    if (at === "first") return indexBetween(null, idx(0));
    if (at === "last") return indexBetween(idx(tracks.length - 1), null);
    const pos = tracks.findIndex((t) => t.id === ("after" in at ? at.after : at.before));
    if (pos < 0) return null;
    return "after" in at
      ? indexBetween(idx(pos), idx(pos + 1))
      : indexBetween(idx(pos - 1), idx(pos));
  }

  write(item: Item) {
    const entries = Object.entries(item).filter(([, v]) => v !== undefined);
    nodesMap(this.ydoc).set(item.id, new Y.Map<unknown>(entries));
    this.store.refresh(item.id);
  }

  patch(id: string, props: Record<string, unknown>) {
    const m = nodesMap(this.ydoc).get(id);
    if (!m) return;
    for (const [k, v] of Object.entries(props)) {
      if (v === undefined || v === null) m.delete(k);
      else if (m.get(k) !== v) m.set(k, v);
    }
    this.store.refresh(id);
  }

  remove(id: string) {
    nodesMap(this.ydoc).delete(id);
    this.store.refresh(id);
  }
}
