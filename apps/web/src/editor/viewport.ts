import { applyOps, type Engine, hitTest, LOCAL, renderPage } from "@arture/engine";
import type { Node } from "@arture/schema";
import { onFontLoad } from "@/lib/font-catalogue";
import { images } from "@/lib/images";
import { cropMode } from "./crop";
import { cursorFor } from "./cursor";
import { drawOps } from "./draw";
import { type Box, corners, nodeBox, normalize, resizeBox } from "./geometry";
import { on, typing } from "./on";
import { drawOverlay } from "./overlay";
import { shortcut } from "./shortcuts";
import { snapMove, union } from "./snap";
import { clampView, fitView, sizeCanvas, wheelPan, zoomAt } from "./view";
import type { Drag, Tool, UiState } from "./viewport-types";

export type { Tool, UiState } from "./viewport-types";

const HANDLE = 8;

// owns the canvas, view and pointer tools; react only reads ui state
export class Viewport {
  private ctx: CanvasRenderingContext2D;
  private view = { x: 0, y: 0, zoom: 1, dpr: 1 };
  // stays fitted through layout changes until the user zooms or pans
  private fitted = true;
  private drag: Drag | null = null;
  private hover: string | null = null;
  private space = false;
  private frame = 0;
  private listeners = new Set<() => void>();
  private state: UiState;
  private cleanup: (() => void)[] = [];
  private preview = new Map<string, Partial<Node>>();
  private painted = new Set<() => void>();
  private guides: { x?: number | undefined; y?: number | undefined } = {};

  constructor(
    private canvas: HTMLCanvasElement,
    private engine: Engine,
    private pageId: string,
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
      on(canvas, "pointerdown", (e) => this.down(e)),
      on(canvas, "pointermove", (e) => this.move(e)),
      on(canvas, "pointerup", (e) => this.up(e)),
      on(canvas, "pointerleave", () => this.setHover(null)),
      on(canvas, "dblclick", (e) => this.editText(this.hitAt(e))),
      on(canvas, "wheel", (e) => this.wheel(e), { passive: false }),
      on(window, "keydown", (e) => this.key(e, true)),
      on(window, "keyup", (e) => this.key(e, false)),
      cropMode(canvas, this, engine),
    );
    this.resize();
    this.fit();
  }

  destroy() {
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
    this.emit({ zoom: fitView(this.view, page.w, page.h, cw, ch) });
  }

  apply(label: string, ops: unknown[]) {
    const r = applyOps(this.engine, { label, ops }, { origin: LOCAL });
    if (r.errors.length) console.warn("ops rejected", r.errors);
    return r;
  }

  private emit(patch: Partial<UiState>) {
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

  setPage(id: string) {
    this.editText(null);
    if (!this.engine.store.has(id)) return;
    this.pageId = id;
    this.hover = null;
    this.engine.select([]);
    this.fit();
    this.emit({ page: id });
  }

  private changed() {
    // the page we show was removed (undo, delete): fall back to the first
    if (!this.engine.store.has(this.pageId)) {
      const first = this.engine.store.pages()[0];
      if (first) return this.setPage(first.id);
    }
    this.emit({ selection: this.engine.selected, version: this.engine.store.version });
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
    renderPage(ctx, this.engine.store, this.pageId, view, shown, images.get);
    const page = this.engine.store.get(this.pageId);
    ctx.setTransform(view.dpr, 0, 0, view.dpr, 0, 0);
    const sel = this.state.selection;
    const hover = this.hover && !sel.includes(this.hover) ? this.screenBox(this.hover) : null;
    drawOverlay(ctx, getComputedStyle(this.canvas), {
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

  private clamp() {
    const page = this.engine.store.get(this.pageId);
    const { clientWidth: cw, clientHeight: ch } = this.canvas;
    if (page && cw && ch) clampView(this.view, page.w, page.h, cw, ch);
  }

  private handleAt(p: { sx: number; sy: number }) {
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

  private down(e: PointerEvent) {
    this.editText(null);
    this.canvas.focus();
    // right click selects what is under it and leaves the rest to the context menu
    if (e.button === 2) {
      const hit = this.hitAt(e);
      if (!hit) this.engine.select([]);
      else if (!this.state.selection.includes(hit)) this.engine.select([hit]);
      return;
    }
    this.canvas.setPointerCapture(e.pointerId);
    const p = this.toWorld(e);
    const tool = this.state.tool;
    if (tool === "hand" || this.space || e.button === 1) {
      this.drag = { kind: "pan", sx: p.sx, sy: p.sy, vx: this.view.x, vy: this.view.y };
      this.canvas.style.cursor = "grabbing";
      return;
    }
    if (tool !== "select") {
      this.drag = { kind: "create", tool, sx: p.x, sy: p.y, box: { x: p.x, y: p.y, w: 0, h: 0 } };
      return;
    }
    const sel = this.state.selection;
    const handle = this.handleAt(p);
    if (handle) {
      const n = this.engine.store.get(sel[0]!)!;
      this.drag = { kind: "resize", id: n.id, handle, sx: p.x, sy: p.y, start: nodeBox(n) };
      return;
    }
    const hit = this.hitAt(e);
    if (!hit) {
      this.engine.select([]);
      return;
    }
    if (e.shiftKey) {
      this.engine.select(sel.includes(hit) ? sel.filter((s) => s !== hit) : [...sel, hit]);
    } else if (!sel.includes(hit)) this.engine.select([hit]);
    const start = new Map<string, Box>();
    for (const id of this.engine.selected) {
      const n = this.engine.store.get(id);
      if (n && !n.locked) start.set(id, nodeBox(n));
    }
    this.drag = { kind: "move", sx: p.x, sy: p.y, start, moved: false };
  }

  private move(e: PointerEvent) {
    const p = this.toWorld(e);
    const d = this.drag;
    if (!d) {
      if (this.state.tool !== "select" || this.space) return;
      const hit = this.hitAt(e);
      this.setHover(hit);
      const node = hit ? this.engine.store.get(hit) : null;
      const selected = !!hit && this.state.selection.includes(hit);
      this.canvas.style.cursor = cursorFor("select", { handle: this.handleAt(p), node, selected });
      return;
    }
    if (d.kind === "pan") {
      this.fitted = false;
      this.view.x = d.vx - (p.sx - d.sx) / this.view.zoom;
      this.view.y = d.vy - (p.sy - d.sy) / this.view.zoom;
      this.clamp();
      this.invalidate();
      return;
    }
    if (d.kind === "create") {
      d.box = normalize(d.sx, d.sy, p.x, p.y, e.shiftKey);
      this.invalidate();
      return;
    }
    const dx = Math.round(p.x - d.sx);
    const dy = Math.round(p.y - d.sy);
    if (d.kind === "move") {
      if (!d.moved && Math.hypot(dx, dy) < 2) return;
      d.moved = true;
      const s = snapMove(this.engine.store, this.pageId, d.start, dx, dy, this.view.zoom, e.altKey);
      this.guides = s.guides;
      const { fx, fy } = s;
      for (const [id, b] of d.start) this.preview.set(id, { x: b.x + fx, y: b.y + fy });
    } else {
      this.preview.set(d.id, resizeBox(d.start, d.handle, dx, dy, e.shiftKey));
    }
    this.invalidate();
  }

  private up(e: PointerEvent) {
    const d = this.drag;
    this.drag = null;
    if (this.canvas.hasPointerCapture(e.pointerId)) this.canvas.releasePointerCapture(e.pointerId);
    if (!d) return;
    if (d.kind === "pan") {
      this.setTool(this.state.tool);
      return;
    }
    if (d.kind === "create") return this.create(d.tool, d.box);
    this.guides = {};
    const ops = [...this.preview].map(([id, props]) => ({ op: "update", id, props }));
    this.preview.clear();
    if (ops.length) this.apply(d.kind === "move" ? "Move" : "Resize", ops);
    this.invalidate();
  }

  private create(tool: Tool, box: Box) {
    const r = this.apply(`Add ${tool}`, drawOps(tool, box, this.pageId));
    const id = r.ids.tmp_new;
    if (id) this.engine.select([id]);
    if (id && tool === "text") this.editText(id, true);
    this.setTool("select");
  }

  private wheel(e: WheelEvent) {
    e.preventDefault();
    const p = this.toWorld(e);
    this.fitted = false;
    const zoom = wheelPan(this.view, e);
    if (zoom) return this.zoomTo(zoom, p.sx, p.sy);
    this.clamp();
    this.invalidate();
  }

  private key(e: KeyboardEvent, down: boolean) {
    if (typing(e.target)) return;
    if (e.code === "Space") {
      this.space = down;
      this.canvas.style.cursor = cursorFor(this.state.tool, { space: down });
      if (down) e.preventDefault();
      return;
    }
    if (down) shortcut(e, this, this.engine);
  }
}
