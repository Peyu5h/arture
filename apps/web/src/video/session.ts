import { LOCAL } from "@arture/engine";
import {
  applyOps,
  type CaptionStyle,
  type Clip,
  type Cut,
  type Footage,
  isFootage,
  type Project,
  patched,
  STILL,
  settled,
  Timeline,
  type TimelineOpInput,
  type TrackKind,
  wholeAt,
} from "@arture/video";
import { MediaPool, openFrames, Peaks, Player, Thumbs } from "@arture/video/media";
import { IndexeddbPersistence } from "y-indexeddb";
import * as Y from "yjs";
import { ensureFont, ensureScripts, onFontLoad } from "@/lib/font-catalogue";
import { media, sweep } from "./media-store";
import { typeIn } from "./type-in";

// decoded pictures held right now; it must stay flat however long an edit is played
if (process.env.NODE_ENV === "development" && typeof window !== "undefined")
  Object.assign(window, { openFrames });

// what the document takes at once
const MOST = 500;

// a drag that is still going: shown everywhere, written nowhere
export interface Gesture {
  clips?: ReadonlyMap<string, Partial<Clip>>;
  project?: Partial<Project>;
  captions?: Partial<CaptionStyle>;
  // where something from the panel would land
  ghost?: { trackId: string; start: number; dur: number };
  // a track that would be made on drop, shown as an empty row
  newTrack?: TrackKind;
  // frame an edge has snapped to
  guide?: number;
  insert?: { trackId: string; at: number };
}

// something being done to one clip right on the picture
export interface Tool {
  name: "type" | "crop" | "mask";
  id: string;
}

// one open project: its document, its files and the player, with nothing from react
export class Session {
  readonly tl: Timeline;
  readonly pool: MediaPool;
  readonly player: Player;
  readonly thumbs: Thumbs;
  readonly peaks: Peaks;
  gesture: Gesture | null = null;
  tool: Tool | null = null;
  // files being read right now, by name
  readonly importing = new Set<string>();
  readonly missing = new Set<string>();
  // captions being made from the sound right now, 0 to 1
  listening: { part: number; stop: () => void } | null = null;
  private listeners = new Set<() => void>();
  private live: { base: Cut; gesture: Gesture | null; tool: Tool | null; cut: Cut } | null = null;
  private off: (() => void)[] = [];
  private ends = new Set<() => void>();
  closed = false;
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
        void this.fonts();
        this.changed();
        this.player.refresh();
      }),
      this.tl.onSelect(() => {
        if (this.tool && !this.tl.selected.includes(this.tool.id)) this.tool = null;
        this.changed();
      }),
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
    const { gesture, tool } = this;
    if (!gesture && !tool) return base;
    const { live } = this;
    if (live?.base === base && live.gesture === gesture && live.tool === tool) return live.cut;
    const clips = new Map(gesture?.clips);
    const worked = tool && this.tl.store.clip(tool.id);
    // words are typed as they stand, not on their way in; a crop is made on the whole picture
    if (worked)
      clips.set(tool.id, {
        ...STILL,
        ...(tool.name === "crop" && isFootage(worked) && this.whole(worked)),
        ...clips.get(tool.id),
      } as Partial<Clip>);
    const cut = patched(base, clips, gesture?.newTrack);
    const captions = gesture?.captions;
    const tracks = captions
      ? cut.tracks.map((t) => (t.style ? { ...t, style: { ...t.style, ...captions } } : t))
      : cut.tracks;
    const project = { ...cut.project, ...gesture?.project };
    this.live = { base, gesture, tool, cut: { ...cut, tracks, project } };
    return this.live.cut;
  }

  private whole(c: Footage): Partial<Clip> {
    const { store } = this.tl;
    const now = settled(c, this.player.frame - c.start);
    const at = wholeAt(now, store.asset(c.asset) ?? store.project, store.project);
    const plain = { crop: undefined, mask: undefined, radius: 0, border: undefined, shadow: 0 };
    return { ...now, ...at, ...plain };
  }

  use(tool: Tool | null) {
    if (this.tool === tool) return;
    this.tool = tool;
    this.changed();
    this.player.refresh();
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

  // more ops than the document takes at once, as one step back. says what went wrong
  applyAll(label: string, ops: TimelineOpInput[]) {
    let wrong: string | undefined;
    this.tl.transact(() => {
      for (let i = 0; i < ops.length; i += MOST)
        wrong ??= this.apply(label, ops.slice(i, i + MOST)).errors[0]?.message;
    }, LOCAL);
    return wrong;
  }

  fonts() {
    const type = typeIn(this.tl.store.cut());
    return Promise.all([
      ...type.map((t) => ensureFont(t.font)),
      ensureScripts(type.map((t) => t.text)),
    ]);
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

  // for work that goes on by itself; answers with a way to call it off again
  onClose(end: () => void) {
    this.ends.add(end);
    return () => void this.ends.delete(end);
  }

  close() {
    this.closed = true;
    for (const end of this.ends) end();
    this.listening?.stop();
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
  await persistence.whenSynced;
  if (signal.aborted) {
    close();
    throw signal.reason;
  }
  const session = new Session(id, ydoc);
  if (process.env.NODE_ENV === "development") Object.assign(window, { video: session });
  session.tl.seed(size.w, size.h);
  session.tl.history.manager.clear();
  await session.fonts();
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
