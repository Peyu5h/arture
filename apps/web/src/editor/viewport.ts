import { applyOps, type Engine, hitTest, LOCAL, renderPage } from "@arture/engine";
import type { Node } from "@arture/schema";
import { onFontLoad } from "@/lib/font-catalogue";
import { images } from "@/lib/images";
import { drawOps } from "./draw";
import { type Box, type Handle, nodeBox, normalize, resizeBox } from "./geometry";
import { on } from "./on";
import { drawOverlay } from "./overlay";
import { shortcut } from "./shortcuts";
import { snapBox, snapTargets, union } from "./snap";

export type Tool = "select" | "frame" | "rect" | "ellipse" | "text" | "hand";
type Drag =
  | { kind: "pan"; sx: number; sy: number; vx: number; vy: number }
  | { kind: "move"; sx: number; sy: number; start: Map<string, Box>; moved: boolean }
  | { kind: "resize"; id: string; handle: Handle; sx: number; sy: number; start: Box }
  | { kind: "create"; tool: Tool; sx: number; sy: number; box: Box };

export interface UiState {
  tool: Tool;
  zoom: number;
  selection: readonly string[];
  version: number;
  page: string;
}

const HANDLE = 8;
const MIN_ZOOM = 0.05;
const MAX_ZOOM = 32;

// owns the canvas, view and pointer tools; react only reads ui state
export class Viewport {
  private ctx: CanvasRenderingContext2D;
  private view = { x: 0, y: 0, zoom: 1, dpr: 1 };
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
    this.state = { tool: "select", zoom: 1, selection: [], version: 0, page: pageId };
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
      on(canvas, "wheel", (e) => this.wheel(e), { passive: false }),
      on(window, "keydown", (e) => this.key(e, true)),
      on(window, "keyup", (e) => this.key(e, false)),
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
    const boxes = this.state.selection.map((id) => this.boxOf(id)).filter((b): b is Box => !!b);
    if (!boxes.length) return null;
    const x = Math.min(...boxes.map((b) => b.x));
    const y = Math.min(...boxes.map((b) => b.y));
    const r = Math.max(...boxes.map((b) => b.x + b.w));
    const btm = Math.max(...boxes.map((b) => b.y + b.h));
    return this.toScreen({ x, y, w: r - x, h: btm - y });
  }

  setTool(tool: Tool) {
    this.emit({ tool });
    this.canvas.style.cursor =
      tool === "hand" ? "grab" : tool === "select" ? "default" : "crosshair";
  }

  zoomTo(zoom: number, cx = this.canvas.clientWidth / 2, cy = this.canvas.clientHeight / 2) {
    const z = Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, zoom));
    const wx = this.view.x + cx / this.view.zoom;
    const wy = this.view.y + cy / this.view.zoom;
    this.view.zoom = z;
    this.view.x = wx - cx / z;
    this.view.y = wy - cy / z;
    this.emit({ zoom: z });
  }

  fit() {
    const page = this.engine.store.get(this.pageId);
    const { clientWidth: cw, clientHeight: ch } = this.canvas;
    if (!page || !cw || !ch) return;
    const z = Math.min((cw - 96) / page.w, (ch - 96) / page.h, 1);
    this.view.zoom = z;
    this.view.x = page.w / 2 - cw / 2 / z;
    this.view.y = page.h / 2 - ch / 2 / z;
    this.emit({ zoom: z });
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

  setPage(id: string) {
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
    const dpr = window.devicePixelRatio || 1;
    this.canvas.width = Math.round(this.canvas.clientWidth * dpr);
    this.canvas.height = Math.round(this.canvas.clientHeight * dpr);
    this.view.dpr = dpr;
    this.invalidate();
  }

  private paint() {
    const { ctx, view } = this;
    renderPage(ctx, this.engine.store, this.pageId, view, this.preview, images.get);
    const page = this.engine.store.get(this.pageId);
    ctx.setTransform(view.dpr, 0, 0, view.dpr, 0, 0);
    const sel = this.state.selection;
    const screen = (b: Box | null) => (b ? this.toScreen(b) : null);
    const hover = this.hover && !sel.includes(this.hover) ? screen(this.boxOf(this.hover)) : null;
    drawOverlay(ctx, getComputedStyle(this.canvas), {
      page: page ? this.toScreen({ x: 0, y: 0, w: page.w, h: page.h }) : null,
      hover,
      selected: sel.map((id) => screen(this.boxOf(id))).filter((b): b is Box => !!b),
      handles: sel.length === 1 ? this.handles(sel[0]!).map(([, x, y]) => [x, y]) : [],
      create: this.drag?.kind === "create" ? this.toScreen(this.drag.box) : null,
      guides: {
        x: this.guides.x === undefined ? undefined : (this.guides.x - view.x) * view.zoom,
        y: this.guides.y === undefined ? undefined : (this.guides.y - view.y) * view.zoom,
      },
    });
    for (const l of this.painted) l();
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

  private handles(id: string): [Handle, number, number][] {
    const b = this.boxOf(id);
    if (!b) return [];
    const s = this.toScreen(b);
    return [
      ["nw", s.x, s.y],
      ["ne", s.x + s.w, s.y],
      ["sw", s.x, s.y + s.h],
      ["se", s.x + s.w, s.y + s.h],
    ];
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

  private setHover(id: string | null) {
    if (id === this.hover) return;
    this.hover = id;
    this.invalidate();
  }

  private down(e: PointerEvent) {
    this.canvas.focus();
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
    if (sel.length === 1) {
      const handle = this.handles(sel[0]!).find(
        ([, hx, hy]) => Math.abs(hx - p.sx) <= HANDLE && Math.abs(hy - p.sy) <= HANDLE,
      );
      const start = this.boxOf(sel[0]!);
      if (handle && start) {
        const n = this.engine.store.get(sel[0]!)!;
        this.drag = {
          kind: "resize",
          id: n.id,
          handle: handle[0],
          sx: p.x,
          sy: p.y,
          start: nodeBox(n),
        };
        return;
      }
    }
    const hit = hitTest(this.engine.store, this.pageId, p.x, p.y);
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
      if (this.state.tool === "select" && !this.space)
        this.setHover(hitTest(this.engine.store, this.pageId, p.x, p.y));
      return;
    }
    if (d.kind === "pan") {
      this.view.x = d.vx - (p.sx - d.sx) / this.view.zoom;
      this.view.y = d.vy - (p.sy - d.sy) / this.view.zoom;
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
      // snap the group to the page and its other top level layers; alt turns it off
      const moved = union(d.start.values());
      const top = [...d.start.keys()].every(
        (id) => this.engine.store.get(id)?.parentId === this.pageId,
      );
      const s =
        moved && top && !e.altKey
          ? snapBox(
              { ...moved, x: moved.x + dx, y: moved.y + dy },
              snapTargets(this.engine.store, this.pageId, d.start),
              6 / this.view.zoom,
            )
          : { dx: 0, dy: 0, vx: undefined, hy: undefined };
      this.guides = { x: s.vx, y: s.hy };
      const fx = dx + Math.round(s.dx);
      const fy = dy + Math.round(s.dy);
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
    this.setTool("select");
  }

  private wheel(e: WheelEvent) {
    e.preventDefault();
    const p = this.toWorld(e);
    if (e.ctrlKey || e.metaKey) {
      this.zoomTo(this.view.zoom * Math.exp(-e.deltaY * 0.01), p.sx, p.sy);
    } else {
      this.view.x += e.deltaX / this.view.zoom;
      this.view.y += e.deltaY / this.view.zoom;
      this.invalidate();
    }
  }

  private key(e: KeyboardEvent, down: boolean) {
    const target = e.target as HTMLElement | null;
    if (target && (target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName)))
      return;
    if (e.code === "Space") {
      this.space = down;
      this.canvas.style.cursor = down ? "grab" : "";
      if (down) e.preventDefault();
      return;
    }
    if (down) shortcut(e, this, this.engine, this.pageId);
  }

  get zoom() {
    return this.view.zoom;
  }
}
