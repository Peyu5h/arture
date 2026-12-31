import {
  type Cut,
  crop,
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
import type * as Y from "yjs";
import { ensureFont, ensureScripts, onFontLoad } from "@/lib/font-catalogue";
import { Camera } from "./camera";
import { Choice } from "./choose/choice";
import type { Sketch } from "./choose/shapes";
import { Pictures } from "./files";
import { isText } from "./node/make";
import { PieceStore } from "./pieces";
import { type Retouch, TIPS, type Tip, type ToolId } from "./tools";

export type Side = "pixels" | "mask";

type Setting =
  | ("retouch" | "wand" | "run" | "sourcing" | "how" | "frame" | "corners" | "shape")
  | ("naming" | "window" | "busy");

// every layer without its light and colours
export const undeveloped = (photo: Photo): Trial =>
  new Map(
    photo.layers.map((l) => [
      l.id,
      l.type === "adjust" ? { visible: false } : { develop: undefined },
    ]),
  );

// one open photo and what is being done with it, with nothing from react
export class Session {
  readonly photo: Photo;
  readonly pieces: PieceStore;
  readonly pictures: Pictures;
  readonly choice: Choice;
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
  how: How = "new";
  // the shape that is drawn next, and the words that are being typed
  shape = "rectangle";
  typing: string | null = null;
  // the layer that is being given a name, and the window that is open over the editor
  naming: string | null = null;
  window: "search" | "picture" | "canvas" | null = null;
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
  // what is being worked out from the whole picture, which has to stay as it is meanwhile
  busy: string | null = null;
  // calls that off, where it can be
  stop: (() => void) | null = null;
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
        this.choice.read();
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
    this.choice = new Choice(this.photo, this.pieces);
    this.choice.read();
    void this.fonts();
    this.off.push(
      onFontLoad(() => {
        this.renderer?.sheets.redrawWords();
        this.redraw();
      }),
      this.photo.onChange(() => {
        // a step back is not about a crop that has only begun
        if (this.cut) this.endCrop(false);
        void this.fonts();
        this.choice.read();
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
  set<K extends Setting>(key: K, value: this[K]) {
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

  get chosen(): Raster | null {
    return this.choice.now;
  }
  choose(raster: Raster | null, as?: string) {
    this.choice.set(raster, as);
  }
  draw(sketch: Sketch | null) {
    this.sketch = sketch;
    this.redraw();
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
    renderer.trial = before ? undeveloped(photo) : trying;
    this.redraw();
  }

  // something that takes a moment, one at a time
  async work(what: string, fn: () => Promise<void>) {
    if (this.busy) return;
    this.set("busy", what);
    try {
      await fn();
    } catch (e) {
      toast.error("That did not work", { description: e instanceof Error ? e.message : String(e) });
    } finally {
      this.set("busy", null);
    }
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

  undo = () => void this.photo.history.undo();
  redo = () => void this.photo.history.redo();
  canUndo = () => !this.busy && this.photo.history.canUndo();
  canRedo = () => !this.busy && this.photo.history.canRedo();

  close() {
    for (const off of this.off) off();
    this.listeners.clear();
    this.painters.clear();
    this.detach();
    this.pictures.close();
  }
}
