import { applyAll, type Engine, hitTest, LOCAL, renderPage } from "@arture/engine";
import type { Node } from "@arture/schema";
import { onFontLoad } from "@/lib/font-catalogue";
import { images } from "@/lib/images";
import { printOf } from "@/lib/presets";
import { cropMode } from "./crop";
import { cursorFor } from "./cursor";
import { type Box, corners } from "./geometry";
import { down, key, move, up, wheel } from "./input";
import { on } from "./on";
import { drawOverlay } from "./overlay";
import { union } from "./snap";
import {
  drawStack,
  isDeck,
  mostVisible,
  onScreen,
  type Stack,
  stackBounds,
  stackOf,
} from "./stack";
import { clampView, fitView, sizeCanvas, zoomAt } from "./view";
import type { Drag, Tool, UiState } from "./viewport-types";

export type { Tool, UiState } from "./viewport-types";

const HANDLE = 8;

// the one on screen, for controls that are handed a layer and nothing else
export const current: { vp: Viewport | null } = { vp: null };

export type Look = {
  // one page at a time, or one under another; by the shape of the pages when it is not said
  pages?: "single" | "stacked";
  // draws a page with more under it than its background
  draw?: typeof renderPage;
};

// owns the canvas, view and pointer tools; react only reads ui state
export class Viewport {
  private ctx: CanvasRenderingContext2D;
  view = { x: 0, y: 0, zoom: 1, dpr: 1 };
  // stays fitted through layout changes until the user zooms or pans
  fitted = true;
  private shape = "";
  private place = 0;
  drag: Drag | null = null;
  private hover: string | null = null;
  space = false;
  private frame = 0;
  private listeners = new Set<() => void>();
  state: UiState;
  private cleanup: (() => void)[] = [];
  preview = new Map<string, Partial<Node>>();
  private painted = new Set<() => void>();
  guides: { x?: number | undefined; y?: number | undefined } = {};

  constructor(
    readonly canvas: HTMLCanvasElement,
    readonly engine: Engine,
    public pageId: string,
    private look: Look = {},
  ) {
    this.ctx = canvas.getContext("2d")!;
    this.state = {
      tool: "select",
      zoom: 1,
      selection: [],
      version: 0,
      page: pageId,
      editing: null,
    };
    const ro = new ResizeObserver(() => this.resize());
    ro.observe(canvas);
    this.cleanup.push(
      () => ro.disconnect(),
      engine.store.subscribe(() => this.changed()),
      engine.onSelect(() => this.changed()),
      images.onLoad(() => this.invalidate()),
      onFontLoad(() => this.invalidate()),
      on(canvas, "pointerdown", (e) => down(this, e)),
      on(canvas, "pointermove", (e) => move(this, e)),
      on(canvas, "pointerup", (e) => up(this, e)),
      on(canvas, "pointerleave", () => this.setHover(null)),
      on(canvas, "dblclick", (e) => this.editText(this.hitAt(e))),
      on(canvas, "wheel", (e) => wheel(this, e), { passive: false }),
      on(window, "keydown", (e) => key(this, e, true)),
      on(window, "keyup", (e) => key(this, e, false)),
      cropMode(canvas, this, engine),
    );
    this.resize();
    this.fit();
    current.vp = this;
  }

  destroy() {
    if (current.vp === this) current.vp = null;
    cancelAnimationFrame(this.frame);
    for (const c of this.cleanup) c();
  }

  subscribe = (l: () => void) => {
    this.listeners.add(l);
    return () => this.listeners.delete(l);
  };
  getState = () => this.state;

  // chrome that follows the canvas (context bar) repositions here, outside react state
  onPaint(l: () => void) {
    this.painted.add(l);
    this.invalidate();
    return () => {
      this.painted.delete(l);
    };
  }

  // a button that lies on the canvas scrolls it like the canvas itself
  scrollFrom(el: HTMLElement) {
    const scroll = (e: WheelEvent) => wheel(this, e);
    el.addEventListener("wheel", scroll, { passive: false });
    return () => el.removeEventListener("wheel", scroll);
  }

  get busy() {
    return this.drag !== null && (this.drag.kind !== "move" || this.drag.moved);
  }

  // union of the selection in canvas pixels
  selectionRect(): Box | null {
    const u = union(this.state.selection.flatMap((id) => this.boxOf(id) ?? []));
    return u ? this.toScreen(u) : null;
  }

  setTool(tool: Tool) {
    this.emit({ tool });
    this.canvas.style.cursor = cursorFor(tool);
  }

  zoomTo(zoom: number, cx = this.canvas.clientWidth / 2, cy = this.canvas.clientHeight / 2) {
    this.fitted = false;
    const z = zoomAt(this.view, zoom, cx, cy);
    this.clamp();
    this.emit({ zoom: z });
  }

  fit() {
    const page = this.engine.store.get(this.pageId);
    const { clientWidth: cw, clientHeight: ch } = this.canvas;
    if (!page || !cw || !ch) return;
    this.fitted = true;
    this.shape = `${page.w}x${page.h}`;
    this.emit({ zoom: fitView(this.view, page.w, page.h, cw, ch) });
  }

  // ids carries tmp ids over when one change takes more than one batch
  apply(label: string, ops: unknown[], ids: Record<string, string> = {}) {
    const r = applyAll(this.engine, { label, ops }, { origin: LOCAL, measure: this.ctx, ids });
    if (r.errors.length) console.warn("ops rejected", r.errors);
    return r;
  }

  emit(patch: Partial<UiState>) {
    this.state = { ...this.state, ...patch };
    for (const l of this.listeners) l();
    this.invalidate();
  }

  // the text layer under the dom editor; `all` selects its text on open
  editAll = false;
  editText(id: string | null, all = false) {
    if (id && this.engine.store.get(id)?.type !== "text") return;
    if (id === this.state.editing) return;
    this.editAll = all;
    if (id) this.engine.select([id]);
    this.emit({ editing: id });
  }

  // starts dragging a photo in its frame; crop.ts sets it
  startCrop: (id: string) => void = () => {};

  // live props drawn over a node until an op commits them; null clears
  setPreview(id: string, props: Partial<Node> | null) {
    if (props) this.preview.set(id, props);
    else this.preview.delete(id);
    this.invalidate();
  }

  // a node's box in canvas pixels, for dom chrome laid over it
  screenBox(id: string) {
    const b = this.boxOf(id);
    return b ? this.toScreen(b) : null;
  }

  // designs stack their pages down the canvas; decks show one page at a time
  get stacked() {
    const p = this.engine.store.get(this.pageId);
    const { pages } = this.look;
    return !!p && (pages ? pages === "stacked" : !isDeck(p));
  }

  // where the add page button goes, under the last page
  addBox() {
    return this.toScreen(this.stack().add);
  }

  stack(): Stack {
    return stackOf(this.engine.store, this.pageId);
  }

  // another stacked page becomes the one you edit, without anything moving on screen
  activate(id: string) {
    const s = this.stack().slots.find((x) => x.id === id);
    if (!s || id === this.pageId) return;
    this.view.x -= s.x;
    this.view.y -= s.y;
    this.editText(null);
    this.pageId = id;
    this.hover = null;
    this.engine.select([]);
    this.emit({ page: id });
  }

  // after a scroll the page filling the screen is the one you edit
  follow() {
    if (!this.stacked) return;
    const { clientWidth: cw, clientHeight: ch } = this.canvas;
    const id = mostVisible(this.stack(), this.view, cw, ch);
    if (id) this.activate(id);
  }

  addPage() {
    const last = this.engine.store.pages().at(-1);
    if (last) this.setPage(this.engine.addPage(last.w, last.h, "#ffffff", last.id));
  }

  setPage(id: string) {
    this.editText(null);
    if (!this.engine.store.has(id)) return;
    if (this.stacked && this.engine.store.has(this.pageId)) {
      // scroll the page into the middle at the current zoom, like moving down a document
      this.activate(id);
      // a view that shows a whole page goes on showing the whole of it, whatever its shape
      if (this.fitted) return this.fit();
      const p = this.engine.store.get(id)!;
      this.view.x = p.w / 2 - this.canvas.clientWidth / 2 / this.view.zoom;
      this.view.y = p.h / 2 - this.canvas.clientHeight / 2 / this.view.zoom;
      this.clamp();
      return this.invalidate();
    }
    this.pageId = id;
    this.hover = null;
    this.engine.select([]);
    this.fit();
    this.emit({ page: id });
  }

  private changed() {
    // the page we show was removed (undo, delete): the one in its place, or the last
    const pages = this.engine.store.pages();
    const at = pages.findIndex((p) => p.id === this.pageId);
    if (at >= 0) this.place = at;
    else {
      const next = pages[this.place] ?? pages.at(-1);
      if (next) return this.setPage(next.id);
    }
    this.emit({ selection: this.engine.selected, version: this.engine.store.version });
    const page = this.engine.store.get(this.pageId);
    if (this.fitted && page && this.shape !== `${page.w}x${page.h}`) this.fit();
  }

  invalidate() {
    if (this.frame) return;
    this.frame = requestAnimationFrame(() => {
      this.frame = 0;
      this.paint();
    });
  }

  private resize() {
    sizeCanvas(this.canvas, this.view, this.fitted);
    if (this.fitted) this.fit();
    else this.invalidate();
  }

  private paint() {
    const { ctx, view } = this;
    const shown = this.state.editing
      ? new Map([...this.preview, [this.state.editing, { visible: false }]])
      : this.preview;
    this.drawPages(shown);
    const page = this.engine.store.get(this.pageId);
    ctx.setTransform(view.dpr, 0, 0, view.dpr, 0, 0);
    const css = getComputedStyle(this.canvas);
    if (this.stacked) {
      const { clientWidth: cw, clientHeight: ch } = this.canvas;
      drawStack(ctx, this.stack(), view, cw, ch, css);
    }
    const sel = this.state.selection;
    const hover = this.hover && !sel.includes(this.hover) ? this.screenBox(this.hover) : null;
    const cut = page ? printOf(page.w, page.h).bleed : 0;
    drawOverlay(ctx, css, {
      trim:
        page && cut
          ? this.toScreen({ x: cut, y: cut, w: page.w - 2 * cut, h: page.h - 2 * cut })
          : null,
      page: page ? this.toScreen({ x: 0, y: 0, w: page.w, h: page.h }) : null,
      hover,
      selected: sel.map((id) => this.screenBox(id)).filter((b): b is Box => !!b),
      handles: sel.length === 1 ? corners(this.screenBox(sel[0]!)).map(([, x, y]) => [x, y]) : [],
      create: this.drag?.kind === "create" ? this.toScreen(this.drag.box) : null,
      guides: {
        x: this.guides.x === undefined ? undefined : (this.guides.x - view.x) * view.zoom,
        y: this.guides.y === undefined ? undefined : (this.guides.y - view.y) * view.zoom,
      },
    });
    for (const l of this.painted) l();
  }

  // every visible page, the active one with its live previews
  private drawPages(shown: Map<string, Partial<Node>>) {
    const { ctx, view, engine } = this;
    const draw = this.look.draw ?? renderPage;
    if (!this.stacked) return draw(ctx, engine.store, this.pageId, view, shown, images.get);
    const { clientWidth: cw, clientHeight: ch } = this.canvas;
    let clear = true;
    for (const s of this.stack().slots) {
      if (!onScreen(s, view, cw, ch)) continue;
      const v = { ...view, x: view.x - s.x, y: view.y - s.y };
      const own = s.id === this.pageId ? shown : undefined;
      draw(ctx, engine.store, s.id, v, own, images.get, clear);
      clear = false;
    }
    if (!clear) return;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
  }

  clamp() {
    const page = this.engine.store.get(this.pageId);
    const { clientWidth: cw, clientHeight: ch } = this.canvas;
    if (!page || !cw || !ch) return;
    const box = this.stacked ? stackBounds(this.stack()) : { x: 0, y: 0, w: page.w, h: page.h };
    clampView(this.view, box, cw, ch);
  }

  handleAt(p: { sx: number; sy: number }) {
    const [id, more] = this.state.selection;
    if (!id || more) return null;
    const near = ([, x, y]: readonly [unknown, number, number]) =>
      Math.abs(x - p.sx) <= HANDLE && Math.abs(y - p.sy) <= HANDLE;
    return corners(this.screenBox(id)).find(near)?.[0] ?? null;
  }

  private boxOf(id: string): Box | null {
    const n = this.engine.store.get(id);
    if (!n) return null;
    const p = this.preview.get(id);
    const abs = this.engine.store.absolute(id);
    return {
      x: abs.x + ((p?.x ?? n.x) - n.x),
      y: abs.y + ((p?.y ?? n.y) - n.y),
      w: p?.w ?? n.w,
      h: p?.h ?? n.h,
    };
  }

  private toScreen(b: Box): Box {
    const { x, y, zoom } = this.view;
    return { x: (b.x - x) * zoom, y: (b.y - y) * zoom, w: b.w * zoom, h: b.h * zoom };
  }

  // world point under a client position; the visible centre when none is given
  toWorld(e?: { clientX: number; clientY: number }) {
    const r = this.canvas.getBoundingClientRect();
    const sx = e ? e.clientX - r.left : r.width / 2;
    const sy = e ? e.clientY - r.top : r.height / 2;
    return { sx, sy, x: this.view.x + sx / this.view.zoom, y: this.view.y + sy / this.view.zoom };
  }

  hitAt(e: { clientX: number; clientY: number }) {
    const p = this.toWorld(e);
    return hitTest(this.engine.store, this.pageId, p.x, p.y);
  }

  setHover(id: string | null) {
    if (id === this.hover) return;
    this.hover = id;
    this.invalidate();
  }
}
