import { LOCAL } from "@arture/engine";
import {
  applyOps,
  type Clip,
  type Cut,
  type Project,
  patched,
  Timeline,
  type TimelineOpInput,
  type TrackKind,
} from "@arture/video";
import { MediaPool, Peaks, Player, Thumbs } from "@arture/video/media";
import { IndexeddbPersistence } from "y-indexeddb";
import * as Y from "yjs";
import { loadCanvasFonts } from "@/lib/canvas-fonts";
import { ensureFont, ensureScripts, onFontLoad } from "@/lib/font-catalogue";
import { media, sweep } from "./media-store";

// a drag that is still going: shown everywhere, written nowhere
export interface Gesture {
  clips?: ReadonlyMap<string, Partial<Clip>>;
  project?: Partial<Project>;
  // where something from the panel would land
  ghost?: { trackId: string; start: number; dur: number };
  // a track that would be made on drop, shown as an empty row
  newTrack?: TrackKind;
  // frame an edge has snapped to
  guide?: number;
  insert?: { trackId: string; at: number };
}

// one open project: its document, its files and the player, with nothing from react
export class Session {
  readonly tl: Timeline;
  readonly pool: MediaPool;
  readonly player: Player;
  readonly thumbs: Thumbs;
  readonly peaks: Peaks;
  gesture: Gesture | null = null;
  // files being read right now, by name
  readonly importing = new Set<string>();
  readonly missing = new Set<string>();
  private listeners = new Set<() => void>();
  private live: { base: Cut; gesture: Gesture; cut: Cut } | null = null;
  private off: (() => void)[] = [];
  private version = 0;

  constructor(
    readonly id: string,
    readonly ydoc: Y.Doc,
  ) {
    this.tl = new Timeline(ydoc);
    this.pool = new MediaPool(media.get, () => this.player.refresh());
    this.player = new Player(() => this.cut(), this.pool);
    this.thumbs = new Thumbs(this.pool);
    this.peaks = new Peaks(this.pool);
    this.off.push(
      this.tl.store.subscribe(() => {
        this.fonts();
        this.changed();
        this.player.refresh();
      }),
      this.tl.onSelect(() => this.changed()),
      onFontLoad(() => this.player.refresh()),
    );
  }

  subscribe = (l: () => void) => {
    this.listeners.add(l);
    return () => {
      this.listeners.delete(l);
    };
  };
  getVersion = () => this.version;

  changed() {
    this.version++;
    for (const l of this.listeners) l();
  }

  // the edit as it looks now, including a drag that is still going
  cut(): Cut {
    const base = this.tl.store.cut();
    const { gesture } = this;
    if (!gesture) return base;
    if (this.live?.base !== base || this.live.gesture !== gesture) {
      const cut = patched(base, gesture.clips ?? new Map(), gesture.newTrack);
      this.live = {
        base,
        gesture,
        cut: { ...cut, project: { ...cut.project, ...gesture.project } },
      };
    }
    return this.live.cut;
  }

  show(gesture: Gesture | null) {
    this.gesture = gesture;
    this.changed();
    this.player.refresh();
  }

  apply(label: string, ops: TimelineOpInput[]) {
    this.gesture = null;
    const r = ops.length
      ? applyOps(this.tl, { label, ops }, { origin: LOCAL })
      : { applied: 0, errors: [], ids: {} };
    // nothing was written, so the store will not say the drag is over
    if (!r.applied) this.show(null);
    return r;
  }

  fonts() {
    const texts: string[] = [];
    for (const c of this.tl.store.allClips())
      if (c.type === "text") {
        texts.push(c.text);
        void ensureFont(c.font);
      }
    void ensureScripts(texts);
  }

  async findMissing() {
    for (const a of this.tl.store.assets())
      if (await media.get(a.id)) this.missing.delete(a.id);
      else this.missing.add(a.id);
    this.changed();
  }

  // the file is back, so everything that failed without it can be tried again
  found(id: string) {
    if (!this.missing.delete(id)) return;
    this.pool.drop(id);
    this.player.reset();
    this.changed();
  }

  close() {
    for (const off of this.off) off();
    this.listeners.clear();
    this.player.destroy();
    this.thumbs.close();
    this.peaks.close();
    this.pool.close();
  }
}

export async function openSession(id: string, size: { w: number; h: number }, signal: AbortSignal) {
  const ydoc = new Y.Doc();
  const persistence = new IndexeddbPersistence(`arture:doc:${id}`, ydoc);
  const close = () => {
    void persistence.destroy();
    ydoc.destroy();
  };
  await Promise.all([persistence.whenSynced, loadCanvasFonts()]);
  if (signal.aborted) {
    close();
    throw signal.reason;
  }
  const session = new Session(id, ydoc);
  session.tl.seed(size.w, size.h);
  session.tl.history.manager.clear();
  session.fonts();
  void session.findMissing().then(() =>
    sweep(
      id,
      session.tl.store.assets().map((a) => a.id),
    ),
  );
  return {
    session,
    close: () => {
      session.close();
      close();
    },
  };
}
