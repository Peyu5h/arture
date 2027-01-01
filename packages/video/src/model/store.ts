import { nodesMap } from "@arture/engine";
import { compareOrder } from "@arture/schema";
import type * as Y from "yjs";
import {
  type Asset,
  type Clip,
  type Cut,
  endOfAll,
  Item,
  isClip,
  PROJECT_ID,
  type Project,
  type Track,
} from "./schema";

type Listener = (changed: ReadonlySet<string>) => void;

// a read model over the yjs map the design engine also uses, so its history works unchanged
export class TimelineStore {
  private items = new Map<string, Item>();
  private lists: { tracks: Track[]; clips: Map<string, Clip[]>; cut: Cut | null } | null = null;
  private listeners = new Set<Listener>();
  version = 0;

  constructor(readonly ydoc: Y.Doc) {
    const ymap = nodesMap(ydoc);
    for (const id of ymap.keys()) this.refresh(id);
    ymap.observeDeep((events) => {
      const changed = new Set<string>();
      for (const e of events) {
        if (e.target === ymap)
          for (const key of (e as Y.YMapEvent<unknown>).keysChanged) changed.add(key);
        else if (typeof e.path[0] === "string") changed.add(e.path[0]);
      }
      for (const id of changed) this.refresh(id);
      this.version++;
      for (const l of this.listeners) l(changed);
    });
  }

  // called after each write inside a transaction, before yjs reports the change
  refresh(id: string) {
    const m = nodesMap(this.ydoc).get(id);
    // anything another client or an older version wrote badly is left out, not trusted
    const parsed = m ? Item.safeParse(Object.fromEntries(m.entries())) : null;
    if (parsed?.success) this.items.set(id, parsed.data);
    else this.items.delete(id);
    this.lists = null;
  }

  get(id: string) {
    return this.items.get(id);
  }

  has(id: string) {
    return this.items.has(id);
  }

  clip(id: string) {
    const i = this.items.get(id);
    return isClip(i) ? i : undefined;
  }

  isLocked(id: string) {
    return !!this.track(this.clip(id)?.trackId ?? "")?.locked;
  }

  track(id: string) {
    const i = this.items.get(id);
    return i?.type === "track" ? i : undefined;
  }

  asset(id: string) {
    const i = this.items.get(id);
    return i?.type === "asset" ? i : undefined;
  }

  get project() {
    return this.items.get(PROJECT_ID) as Project;
  }

  // back to front
  tracks(kind?: Track["kind"]) {
    const { tracks } = this.derived();
    return kind ? tracks.filter((t) => t.kind === kind) : tracks;
  }

  clips(trackId: string): readonly Clip[] {
    return this.derived().clips.get(trackId) ?? [];
  }

  assets() {
    return [...this.items.values()]
      .filter((i): i is Asset => i.type === "asset")
      .sort((a, b) => b.addedAt - a.addedAt || (a.id < b.id ? -1 : 1));
  }

  *allClips() {
    for (const t of this.tracks()) yield* this.clips(t.id);
  }

  get end() {
    return endOfAll(this.allClips());
  }

  cut(): Cut {
    const d = this.derived();
    d.cut ??= {
      project: this.project,
      tracks: d.tracks.map((t) => ({ ...t, clips: d.clips.get(t.id) ?? [] })),
      assets: Object.fromEntries(this.assets().map((a) => [a.id, a])),
    };
    return d.cut;
  }

  subscribe(listener: Listener) {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  private derived() {
    if (this.lists) return this.lists;
    const tracks: Track[] = [];
    const clips = new Map<string, Clip[]>();
    for (const i of this.items.values()) {
      if (i.type === "track") tracks.push(i);
      else if (isClip(i)) {
        const list = clips.get(i.trackId);
        if (list) list.push(i);
        else clips.set(i.trackId, [i]);
      }
    }
    const front = (t: Track) => Number(t.kind === "caption");
    tracks.sort((a, b) => front(a) - front(b) || compareOrder(a, b));
    for (const list of clips.values())
      list.sort((a, b) => a.start - b.start || (a.id < b.id ? -1 : 1));
    this.lists = { tracks, clips, cut: null };
    return this.lists;
  }
}
