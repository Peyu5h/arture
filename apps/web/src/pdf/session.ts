import type { Engine } from "@arture/engine";
import type { Reach } from "@arture/pdf";
import type { Value } from "@arture/pdf/write";
import type { NodeOf } from "@arture/schema";
import { toast } from "@arture/ui";
import type * as Y from "yjs";
import type { Viewport } from "@/editor/viewport";
import { drawOver } from "./draw";
import { EveryPage } from "./every/layer";
import type { Every } from "./every/settings";
import { Forms } from "./form/fields";
import { Reader } from "./reader";
import type { Scans } from "./scan/placed";
import { Sheets } from "./sheets";
import { readFile } from "./store";
import { INKS, type Ink, type InkTool, isOwn, type OwnTool, type ToolId } from "./tools";
import { type PageWords, Words } from "./words";
import { Work } from "./work/work";

export type PageNode = NodeOf<"page">;
type Box = { x: number; y: number; w: number; h: number };
export type Question = {
  name: string;
  again: boolean;
  answer: (password: string | null) => void;
};

type Setting =
  | ("asking" | "busy" | "picking" | "picturing" | "signing" | "saving" | "scanning")
  | ("searching" | "finding" | "cropping");

function watch<T>(map: Y.Map<T>, l: () => void) {
  map.observe(l);
  return () => map.unobserve(l);
}

// one open pdf and what is being done with it, with nothing from react
export class PdfSession {
  readonly work = new Work();
  readonly reader: Reader;
  readonly sheets: Sheets;
  readonly words: Words;
  readonly forms: Forms;
  readonly every: EveryPage;
  readonly draw: ReturnType<typeof drawOver>;
  vp: Viewport | null = null;
  // a tool of this editor; the others are the canvas's
  own: OwnTool | null = null;
  // the pages chosen in the list
  chosen: ReadonlySet<string> = new Set();
  // the password a file asks for
  asking: Question | null = null;
  busy: string | null = null;
  // the page after which files are being picked; undefined while nobody is asked for any
  picking: string | null | undefined = undefined;
  // pictures to lay on the page are being picked
  picturing = false;
  // where a signature is being asked for: in the middle of the screen, or in a field for one
  signing: "here" | { page: string; box: Box } | null = null;
  // the window for saving, and which pages it begins with
  saving: "all" | "chosen" | null = null;
  // the page whose edges are being pulled in
  cropping: string | null = null;
  // the window for reading scanned pages
  scanning = false;
  searching = false;
  // the panel for it is asked for
  finding = false;
  // what the page on screen says, once it is read
  near: PageWords | null = null;
  // the words of it that are chosen
  picked: readonly Reach[] = [];
  inks: Record<InkTool, Ink> = INKS;
  private reading = "";
  private listeners = new Set<() => void>();
  private painters = new Set<() => void>();
  private version = 0;
  private offs: (() => void)[];

  constructor(
    readonly id: string,
    readonly engine: Engine,
  ) {
    const bytes = async (file: string) => {
      const blob = await readFile(id, file);
      if (!blob) throw new Error("This file is not on this device");
      return new Uint8Array(await blob.arrayBuffer());
    };
    this.reader = new Reader(bytes);
    this.sheets = new Sheets(this.reader, this.work, bytes, () => this.redraw());

    const scans: Scans = engine.ydoc.getMap("scans");
    this.words = new Words(this.reader, scans);
    const values = engine.ydoc.getMap<Value>("values");
    const every = engine.ydoc.getMap<unknown>("every");
    engine.history.manager.addToScope([values, every]);
    this.forms = new Forms(this.reader, values);
    this.every = new EveryPage(every, () => this.pages);
    this.draw = drawOver(this.sheets, this.every);
    this.offs = [
      engine.store.subscribe(this.changed),
      watch(values, this.changed),
      watch(scans, () => {
        this.reading = "";
        this.changed();
      }),
      watch(every, () => {
        this.every.changed();
        this.changed();
        this.redraw();
      }),
      engine.onSelect(() => {
        if (engine.selected.length) this.pick([]);
        this.changed();
      }),
    ];
  }

  attach(vp: Viewport) {
    this.vp = vp;
    this.offs.push(vp.subscribe(this.changed));
    this.changed();
  }
  detach() {
    this.vp = null;
  }

  subscribe = (l: () => void) => {
    this.listeners.add(l);
    return () => void this.listeners.delete(l);
  };
  getVersion = () => this.version;
  changed = () => {
    this.readPage();
    this.version++;
    for (const l of this.listeners) l();
  };
  private readPage() {
    const { page } = this;
    const key = page ? `${page.id} ${JSON.stringify(page.source)}` : "";
    if (key === this.reading) return;
    this.reading = key;
    this.near = null;
    this.picked = [];
    if (!page?.source) return;
    void this.words.page(page.source).then(
      (words) => {
        if (this.reading !== key) return;
        this.near = words;
        this.changed();
        this.redraw();
      },
      // a page that cannot be read can still be looked at and drawn on
      () => undefined,
    );
  }
  pick(reach: readonly Reach[]) {
    if (!reach.length && !this.picked.length) return;
    this.picked = reach;
    this.vp?.invalidate();
    this.changed();
  }
  setInk(tool: InkTool, ink: Partial<Ink>) {
    this.inks = { ...this.inks, [tool]: { ...this.inks[tool], ...ink } };
    this.changed();
  }
  // a page or a picture has arrived, so what shows it is drawn again
  onDraw(l: () => void) {
    this.painters.add(l);
    return () => void this.painters.delete(l);
  }
  redraw = () => {
    this.vp?.invalidate();
    for (const l of this.painters) l();
  };

  get pages() {
    return this.engine.store.pages() as PageNode[];
  }
  get page(): PageNode | undefined {
    return this.pages.find((p) => p.id === this.vp?.pageId) ?? this.pages[0];
  }
  get empty() {
    return !this.pages.length;
  }

  get tool(): ToolId {
    const tool = this.vp?.state.tool ?? "select";
    return this.own ?? (tool === "frame" ? "select" : tool);
  }
  use(tool: ToolId) {
    this.own = isOwn(tool) ? tool : null;
    this.vp?.editText(null);
    if (this.own) this.engine.select([]);
    this.vp?.setTool(isOwn(tool) ? "select" : tool);
    this.changed();
  }
  choose(pages: Iterable<string>) {
    this.chosen = new Set(pages);
    this.changed();
  }
  set<K extends Setting>(key: K, value: this[K]) {
    Object.assign(this, { [key]: value });
    this.changed();
  }

  fill(file: string, field: string, value: Value) {
    this.engine.transact(() => this.forms.values.set(`${file}/${field}`, value));
  }

  setEvery<K extends keyof Every>(kind: K, value: Every[K] | null) {
    const { map } = this.every;
    this.engine.transact(() => (value ? map.set(kind, value) : map.delete(kind)));
  }
  tryEvery(part: Every) {
    this.every.try(part);
    this.redraw();
  }

  async hasForm() {
    const files = new Set(this.pages.flatMap((p) => p.source?.file ?? []));
    const docs = await Promise.all([...files].map((f) => this.reader.file(f)));
    return (await Promise.all(docs.map((d) => d.getFieldObjects()))).some((f) => f !== null);
  }

  // something that takes a moment, one at a time
  async during(what: string, fn: () => Promise<void>) {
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

  undo = () => void this.engine.history.undo();
  redo = () => void this.engine.history.redo();
  canUndo = () => !this.busy && this.engine.history.canUndo;
  canRedo = () => !this.busy && this.engine.history.canRedo;

  close() {
    for (const off of this.offs) off();
    this.listeners.clear();
    this.painters.clear();
    this.sheets.close();
    this.reader.close();
    this.work.stop();
  }
}
