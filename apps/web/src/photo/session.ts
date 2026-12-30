import {
  add,
  type Cut,
  crop,
  type Develop,
  extent,
  type How,
  type Layer,
  Photo,
  type Raster,
  remove,
  type Spot,
  turnedAll,
} from "@arture/photo";
import { Renderer, type Trial } from "@arture/photo/render";
import { toast } from "@arture/ui";
import { IndexeddbPersistence } from "y-indexeddb";
import * as Y from "yjs";
import { ensureFont, ensureScripts, onFontLoad } from "@/lib/font-catalogue";
import { localDocs } from "@/lib/local-docs";
import { Camera } from "./camera";
import type { Sketch } from "./choose/shapes";
import { keepPicture, Pictures } from "./files";
import { isText } from "./node/make";
import { PieceStore } from "./pieces";
import { type Retouch, TIPS, type Tip, type ToolId } from "./tools";

export type Side = "pixels" | "mask";

// one open photo and what is being done with it, with nothing from react
export class Session {
  readonly photo: Photo;
  readonly pieces: PieceStore;
  readonly pictures: Pictures;
  readonly camera = new Camera(() => this.redraw());
  renderer: Renderer | null = null;
  tool: ToolId = "move";
  // every tool keeps a tip of its own
  brushes: Record<keyof typeof TIPS, Tip> = TIPS;
  retouch: Retouch = "lighten";
  // what a brush lays down, and what it swaps with; a mask has light and dark of its own
  private inks: Record<Side, [string, string]> = {
    pixels: ["#1c1c1c", "#ffffff"],
    mask: ["#000000", "#ffffff"],
  };
  // where clone copies from, and how far that is from where it goes once it has begun
  source: Spot | null = null;
  shift: Spot | null = null;
  sourcing = false;
  // where the last stroke ended
  ended: Spot | null = null;
  // which px count as alike, and whether they have to touch
  wand = { tolerance: 24, touching: true };
  run = { round: false, fades: false };
  active: string | null = null;
  side: Side = "pixels";
  chosen: Raster | null = null;
  // what was chosen before that, to go back to it
  private had: Raster | null = null;
  how: How = "new";
  // the shape that is drawn next, and the words that are being typed
  shape = "rectangle";
  typing: string | null = null;
  frame: "box" | "round" = "box";
  corners = false;
  // the outline that is being drawn, and what becomes of it
  sketch: Sketch | null = null;
  sketchHow: How = "new";
  // settings that are being tried and are written nowhere
  private trying: Trial = new Map();
  // what is left of the picture while it is cropped, and the shape that is kept to
  cut: (Cut & { shape: string }) | null = null;
  before = false;
  private listeners = new Set<() => void>();
  private painters = new Set<() => void>();
  private version = 0;
  private off: (() => void)[] = [];

  constructor(
    readonly id: string,
    readonly ydoc: Y.Doc,
  ) {
    this.photo = new Photo(ydoc);
    this.pictures = new Pictures(() => this.redraw());
    let told = false;
    this.pieces = new PieceStore(
      id,
      () => {
        this.readChosen();
        this.redraw();
      },
      () => {
        if (!told)
          toast.error("There is not enough space to keep your brush strokes", {
            description: "Export the photo before you close this tab.",
          });
        told = true;
      },
    );
    this.active = this.photo.layers.at(-1)?.id ?? null;
    this.readChosen();
    void this.fonts();
    this.off.push(
      onFontLoad(() => {
        this.renderer?.redrawWords();
        this.redraw();
      }),
      this.photo.onChange(() => {
        // a step back is not about a crop that has only begun
        if (this.cut) this.endCrop(false);
        void this.fonts();
        this.readChosen();
        if (!this.photo.layer(this.typing)) this.typing = null;
        if (!this.photo.layer(this.active)) this.active = this.photo.layers.at(-1)?.id ?? null;
        if (this.side === "mask" && !this.photo.mask(this.active ?? "")) this.side = "pixels";
        this.changed();
      }),
    );
  }

  subscribe = (l: () => void) => {
    this.listeners.add(l);
    return () => void this.listeners.delete(l);
  };
  getVersion = () => this.version;
  // something the panels show has changed, the picture too
  changed = () => {
    this.version++;
    for (const l of this.listeners) l();
    this.redraw();
  };
  onDraw(l: () => void) {
    this.painters.add(l);
    return () => void this.painters.delete(l);
  }
  // only the picture has to be drawn again
  redraw = () => {
    for (const l of this.painters) l();
  };

  get layer(): Layer | undefined {
    return this.photo.layer(this.active);
  }
  // as it is seen, with what is being tried
  seen(l: Layer): Layer {
    return { ...l, ...this.trying.get(l.id) } as Layer;
  }
  pick(id: string | null, side: Side = "pixels") {
    if (this.active === id && this.side === side) return;
    this.active = id;
    this.side = side;
    this.photo.part();
    this.changed();
  }
  use(tool: ToolId) {
    if (this.tool === tool) return;
    if (this.cut) this.endCrop(false);
    this.sketch = null;
    this.type(null);
    this.tool = tool;
    if (tool === "crop" && !this.photo.empty)
      this.cut = { box: { x: 0, y: 0, ...this.photo.size }, turn: 0, shape: "free" };
    this.changed();
  }
  setCut(cut: Partial<NonNullable<Session["cut"]>>) {
    if (!this.cut) return;
    this.cut = { ...this.cut, ...cut };
    this.trying = this.cut.turn ? turnedAll(this.photo, this.cut.box, this.cut.turn) : new Map();
    this.tryAll();
    this.changed();
  }
  endCrop(keep: boolean) {
    const { cut } = this;
    this.cut = null;
    this.trying = new Map();
    this.tryAll();
    if (cut && keep) {
      const { x, y, w, h } = cut.box;
      const [cx, cy] = [Math.round(x), Math.round(y)];
      crop(this.photo, { x: cx, y: cy, w: Math.round(w), h: Math.round(h) }, cut.turn);
      this.camera.fit(this.photo.size);
    }
    this.tool = "move";
    this.changed();
  }
  set<K extends "retouch" | "wand" | "run" | "sourcing" | "how" | "frame" | "corners" | "shape">(
    key: K,
    value: this[K],
  ) {
    Object.assign(this, { [key]: value });
    this.changed();
  }
  get brush(): Tip {
    return this.brushes[this.tool as keyof typeof TIPS] ?? this.brushes.brush;
  }
  setBrush(tip: Partial<Tip>) {
    const key = this.tool in this.brushes ? (this.tool as keyof typeof TIPS) : "brush";
    this.brushes = { ...this.brushes, [key]: { ...this.brushes[key], ...tip } };
    this.changed();
  }
  get colors() {
    return this.inks[this.side];
  }
  setColors(colors: [string, string]) {
    this.inks = { ...this.inks, [this.side]: colors };
    this.changed();
  }
  type(id: string | null) {
    const was = this.photo.layer(this.typing);
    if (this.typing === id) return;
    this.typing = id;
    // words left empty go away, as in other tools
    if (isText(was) && !was.node.runs.some((r) => r.text.trim())) remove(this.photo, was.id);
    if (!id && this.tool === "text") this.tool = "move";
    this.changed();
  }
  // the typefaces of the words on it
  fonts = () => {
    const runs = this.photo.layers.flatMap((l) => (isText(l) ? l.node.runs : []));
    const families = new Set(runs.map((r) => r.font));
    const words = ensureScripts(runs.map((r) => r.text));
    return Promise.all([...[...families].map(ensureFont), words]);
  };
  copyFrom(source: Spot) {
    this.source = source;
    this.shift = null;
    this.sourcing = false;
    this.changed();
  }

  // what can be painted on from now on; null is everything
  choose(raster: Raster | null, as?: string) {
    if (raster && !extent(raster)) raster = null;
    if (!raster && !this.chosen) return;
    if (this.chosen) this.had = this.chosen;
    const { photo } = this;
    this.chosen = raster;
    const id = raster && this.pieces.put(raster.data as Uint8Array<ArrayBuffer>);
    this.known = id;
    photo.edit(() => {
      photo.chosen = raster && id ? { id, w: raster.w, h: raster.h } : null;
    }, as);
  }
  draw(sketch: Sketch | null) {
    this.sketch = sketch;
    this.redraw();
  }
  chooseAgain() {
    if (this.had) this.choose(this.had);
  }
  // the name of the raster that is at hand
  private known: string | null = null;
  private readChosen() {
    const c = this.photo.chosen;
    if ((c?.id ?? null) === this.known) return;
    const data = c && this.pieces.get(c.id);
    // on its way, and it says so when it is there
    if (data === undefined) return;
    this.known = c?.id ?? null;
    this.chosen = c && data ? { w: c.w, h: c.h, data } : null;
  }

  // shown at once and written when it is let go
  try(id: string | null, patch?: Partial<Layer>) {
    this.trying = id && patch ? new Map([[id, patch]]) : new Map();
    this.tryAll();
  }
  // the picture without its light, colours and effects, to see what they do
  compare(before: boolean) {
    this.before = before;
    this.tryAll();
    this.changed();
  }
  private tryAll() {
    const { renderer, before, photo, trying } = this;
    if (!renderer) return;
    const plain = { develop: undefined };
    renderer.trial = before
      ? new Map(photo.layers.map((l) => [l.id, l.type === "adjust" ? { visible: false } : plain]))
      : trying;
    this.redraw();
  }

  // the whole picture, small, for counting and for samples
  whole(side: number, cover?: { w: number; h: number }): ImageData | null {
    if (!this.renderer || this.photo.empty) return null;
    const v = this.view(side, cover);
    return new ImageData(this.renderer.read(v), v.w, v.h);
  }
  private view(side: number, cover?: { w: number; h: number }) {
    const { w, h } = this.photo.size;
    const zoom = cover ? Math.max(cover.w / w, cover.h / h) : side / Math.max(w, h);
    const size = cover ?? { w: Math.ceil(w * zoom), h: Math.ceil(h * zoom) };
    return { x: (w - size.w / zoom) / 2, y: (h - size.h / zoom) / 2, zoom, ...size };
  }
  // what goes into the curves and levels of the active layer
  input(side: number): Uint8ClampedArray | null {
    const { active, layer } = this;
    if (!active || !layer) return null;
    const develop = { ...layer.develop, curves: undefined, levels: undefined };
    return this.as(develop, (r) => r.alone(this.view(side), active));
  }
  // the same as if the active layer had these settings
  sample(develop: Develop, w: number, h: number): ImageData | null {
    return this.as({ ...this.layer?.develop, ...develop }, () => this.whole(0, { w, h }));
  }
  private as<T>(develop: Develop, fn: (r: Renderer) => T): T | null {
    return this.trial(new Map([[this.active ?? "", { develop }]]), fn);
  }
  // reads something as if the layers were like this
  trial<T>(as: Trial, fn: (r: Renderer) => T): T | null {
    const { renderer } = this;
    if (!renderer) return null;
    const { trial } = renderer;
    renderer.trial = as;
    try {
      return fn(renderer);
    } finally {
      renderer.trial = trial;
    }
  }
  // once everything the picture is made of is there
  whenReady(fn: () => void) {
    let done = false;
    const look = () => {
      if (done || !this.renderer?.complete || this.photo.empty) return;
      done = true;
      off();
      fn();
    };
    const off = this.onDraw(() => requestAnimationFrame(look));
    look();
    return off;
  }

  // an empty picture gets a size and one white layer
  blank(w: number, h: number) {
    const { photo } = this;
    photo.edit(() => {
      photo.size = { w, h };
      this.active = add(photo, { type: "fill", name: "Background", fill: "#ffffff", locked: true });
    });
    photo.history.clear();
    this.camera.fit(photo.size);
    this.changed();
  }

  attach(canvas: HTMLCanvasElement) {
    this.renderer = new Renderer(canvas, this.photo, {
      picture: this.pictures.get,
      piece: this.pieces.get,
    });
    this.tryAll();
    return this.renderer;
  }
  detach() {
    this.renderer?.close();
    this.renderer = null;
  }

  // files picked, dropped or pasted: the first makes the picture, others lie on it as layers
  async open(files: Iterable<File>) {
    for (const file of files) {
      const p = await keepPicture(file);
      if (typeof p === "string") {
        toast("Could not open that file", { description: p });
        continue;
      }
      const { photo } = this;
      const { asset, name, w, h } = p;
      if (photo.empty) {
        photo.edit(() => {
          photo.size = { w, h };
          this.active = add(photo, { type: "picture", name, asset, size: [w, h], locked: true });
        });
        photo.history.clear();
        localDocs.name(this.id, name);
        this.camera.fit(photo.size);
        continue;
      }
      const to = photo.size;
      const k = Math.min(1, to.w / w, to.h / h);
      const box = { w: w * k, h: h * k, x: (to.w - w * k) / 2, y: (to.h - h * k) / 2 };
      this.active = add(photo, { type: "picture", name, asset, size: [w, h], ...box });
    }
    this.changed();
  }

  undo = () => void this.photo.history.undo();
  redo = () => void this.photo.history.redo();
  canUndo = () => this.photo.history.canUndo();
  canRedo = () => this.photo.history.canRedo();

  close() {
    for (const off of this.off) off();
    this.listeners.clear();
    this.painters.clear();
    this.detach();
    this.pictures.close();
  }
}

export async function openSession(id: string, off: AbortSignal) {
  const ydoc = new Y.Doc();
  const store = new IndexeddbPersistence(`arture:doc:${id}`, ydoc);
  await store.whenSynced;
  const close = async (s?: Session) => {
    s?.close();
    await s?.pieces.settled();
    void store.destroy();
    ydoc.destroy();
  };
  if (off.aborted) {
    void close();
    return null;
  }
  const session = new Session(id, ydoc);
  void session.pieces.sweep(session.photo.used()).catch(() => undefined);
  return { session, close: () => void close(session) };
}
