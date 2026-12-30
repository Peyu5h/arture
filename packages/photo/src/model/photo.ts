import { compareOrder } from "@arture/schema";
import * as Y from "yjs";
import { Chosen, Layer, type Mask, type Pieces, Size } from "./schema";

export const LOCAL = "local";
export const newId = () => Math.random().toString(36).slice(2, 10).padEnd(8, "0");

// "pixels" and "mask" are maps of their own beside the settings of a layer, so that two people can
// paint in different places
export const PIXELS = "pixels";
export const MASK = "mask";
const BASE = "base";
type Stored = Y.Map<unknown>;
const NONE: Pieces = new Map();
// ms between two edits that belong together
const SOON = 1000;

// one picture with its layers, one way in for every change, and the steps back
export class Photo {
  readonly history: Y.UndoManager;
  private readonly root: Y.Map<unknown>;
  readonly stored: Y.Map<Stored>;
  private memo: { list: Layer[]; by: Map<string, Layer> } | null = null;
  private listeners = new Set<() => void>();
  private last: { as: string | undefined; at: number } | undefined;

  constructor(readonly doc: Y.Doc) {
    this.root = doc.getMap("photo");
    this.stored = doc.getMap("layers");
    this.history = new Y.UndoManager([this.root, this.stored], {
      trackedOrigins: new Set([LOCAL]),
      captureTimeout: 0,
    });
    this.history.on("stack-item-popped", () => {
      this.last = undefined;
    });
    const heard = () => {
      this.memo = null;
      for (const l of this.listeners) l();
    };
    this.root.observe(heard);
    this.stored.observeDeep(heard);
  }

  onChange(l: () => void) {
    this.listeners.add(l);
    return () => void this.listeners.delete(l);
  }

  // everything in it is one step back; so are edits that go by the same name, one right after the
  // other
  // with `more` it goes with the step before, however long ago that was
  edit<T>(fn: () => T, as?: string, more = false): T {
    const now = Date.now();
    const joins = more || (!!as && as === this.last?.as && now - this.last.at < SOON);
    this.history.captureTimeout = joins ? Number.POSITIVE_INFINITY : 0;
    try {
      return this.doc.transact(fn, LOCAL);
    } finally {
      this.last = { as, at: now };
      // an edit inside a larger one is seen by the next, before anybody hears of them
      this.memo = null;
    }
  }
  // whatever comes next is a step of its own
  part() {
    this.last = undefined;
  }

  get size(): Size {
    const q = Size.safeParse(this.root.toJSON());
    return q.success ? q.data : { w: 1080, h: 1080 };
  }
  set size(s: Size) {
    this.root.set("w", Math.round(s.w));
    this.root.set("h", Math.round(s.h));
  }
  get chosen(): Chosen | null {
    return Chosen.safeParse(this.root.get("chosen")).data ?? null;
  }
  set chosen(c: Chosen | null) {
    if (c) this.root.set("chosen", c);
    else if (this.root.has("chosen")) this.root.delete("chosen");
  }
  get empty() {
    return !this.root.has("w");
  }

  // from the bottom up. what this version cannot read is passed over, not lost
  get layers(): Layer[] {
    return this.read().list;
  }
  layer(id: string | null | undefined): Layer | undefined {
    return id ? this.read().by.get(id) : undefined;
  }
  private read() {
    if (this.memo) return this.memo;
    const list: Layer[] = [];
    for (const [id, m] of this.stored.entries()) {
      const plain: Record<string, unknown> = { id };
      for (const [k, v] of m.entries()) if (!(v instanceof Y.AbstractType)) plain[k] = v;
      const q = Layer.safeParse(plain);
      if (q.success) list.push(q.data);
    }
    list.sort(compareOrder);
    this.memo = { list, by: new Map(list.map((l) => [l.id, l])) };
    return this.memo;
  }

  // painted pieces lie over what a layer began as
  pixels(id: string): Pieces {
    const m = this.stored.get(id)?.get(PIXELS);
    return m instanceof Y.Map ? new Map(m.entries()) : NONE;
  }
  mask(id: string): Mask | null {
    const m = this.stored.get(id)?.get(MASK);
    if (!(m instanceof Y.Map)) return null;
    const pieces = new Map(m.entries()) as Map<string, unknown>;
    const base = pieces.get(BASE) === 0 ? 0 : 1;
    pieces.delete(BASE);
    return { base, pieces: pieces as Map<string, string> };
  }

  // the names of all painted pieces that are in use
  used(): Set<string> {
    const out = new Set<string>(this.chosen ? [this.chosen.id] : []);
    for (const id of this.stored.keys()) {
      for (const p of this.pixels(id).values()) out.add(p);
      for (const p of this.mask(id)?.pieces.values() ?? []) out.add(p);
    }
    return out;
  }
  // and of the files it was made from
  assets(): Set<string> {
    return new Set(this.layers.flatMap((l) => (l.type === "picture" ? [l.asset] : [])));
  }
}

export const pixelsMap = (pieces: Pieces) => new Y.Map<unknown>(pieces);
export const maskMap = ({ base, pieces }: Mask) => new Y.Map<unknown>([...pieces, [BASE, base]]);
