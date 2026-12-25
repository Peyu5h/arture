import type { Cell, Rect } from "@arture/sheet";
import type { Session } from "../session";
import { paintCells } from "./cells";
import { paintFilter } from "./filter";
import { paintHeads } from "./head";
import { HEAD, Layout } from "./layout";
import { type Drag, paintGuides, paintMarks } from "./marks";
import { loadFigures } from "./text";
import { paintOf } from "./theme";

// browsers stop at about this many px
const TALLEST = 16_000_000;
const SPARE = { rows: 60, cols: 6, least: 26 };

// the window onto the sheet: a scroller of the browser's own under a canvas that is drawn anew
// for every frame in which something changed
export class GridView {
  layout: Layout;
  drag: Drag = {};
  // after every drawing, for what is placed over the canvas
  onDraw: (at: Layout) => void = () => {};
  private frame = 0;
  private walk = 0;
  private shown = "";
  private hits: { of: unknown; set: Set<string> } | null = null;
  private off: (() => void)[] = [];
  private readonly ctx: CanvasRenderingContext2D;

  constructor(
    readonly s: Session,
    readonly root: HTMLElement,
    readonly scroller: HTMLElement,
    private spacer: HTMLElement,
    private canvas: HTMLCanvasElement,
  ) {
    this.ctx = canvas.getContext("2d", { alpha: false })!;
    this.layout = this.measure();
    const redraw = () => this.draw();
    const resized = new ResizeObserver(redraw);
    resized.observe(scroller);
    const mode = new MutationObserver(redraw);
    mode.observe(document.documentElement, { attributeFilter: ["class", "data-theme"] });
    const scrolled = () => {
      const { view } = s;
      // the browser reports the old place once more while another sheet is put in
      if (this.shown !== s.sheet.id) return;
      view.x = scroller.scrollLeft;
      view.y = scroller.scrollTop;
      this.paint();
    };
    scroller.addEventListener("scroll", scrolled, { passive: true });
    this.off.push(
      s.subscribe(redraw),
      () => resized.disconnect(),
      () => mode.disconnect(),
      () => scroller.removeEventListener("scroll", scrolled),
    );
    s.reveal = (c) => this.reveal(c);
    void loadFigures().then(redraw);
    this.paint();
  }

  close() {
    for (const off of this.off) off();
    cancelAnimationFrame(this.frame);
    clearTimeout(this.walk);
  }

  draw = () => {
    this.frame ||= requestAnimationFrame(() => this.paint());
  };

  private measure() {
    const { scroller, s } = this;
    const { sheet, view } = s;
    return new Layout(sheet, s.zoom, scroller.clientWidth, scroller.clientHeight, view.x, view.y);
  }

  private grow() {
    const { sheet, zoom } = this.s;
    const { side, w, h, sx, sy } = this.layout;
    const { rowTrack, colTrack, used } = sheet;
    const row = Math.max(used.rows, rowTrack.find((sy + h) / zoom)) + SPARE.rows;
    const col = Math.max(used.cols, colTrack.find((sx + w) / zoom), SPARE.least) + SPARE.cols;
    const tall = HEAD + rowTrack.start(Math.min(row, rowTrack.axis.count)) * zoom;
    const wide = side + colTrack.start(Math.min(col, colTrack.axis.count)) * zoom;
    const size = `${Math.min(TALLEST, wide)}px ${Math.min(TALLEST, tall)}px`;
    if (this.spacer.dataset.size === size) return;
    this.spacer.dataset.size = size;
    [this.spacer.style.width, this.spacer.style.height] = size.split(" ") as [string, string];
  }

  private paint() {
    cancelAnimationFrame(this.frame);
    this.frame = 0;
    const { s, scroller, canvas, ctx } = this;
    const { view, sheet } = s;
    this.layout = this.measure();
    this.grow();
    if (this.shown !== sheet.id) {
      this.shown = sheet.id;
      scroller.scrollTo(view.x, view.y);
    }
    const at = this.layout;
    const dpr = window.devicePixelRatio || 1;
    const [w, h] = [Math.round(at.w * dpr), Math.round(at.h * dpr)];
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
      canvas.style.width = `${at.w}px`;
      canvas.style.height = `${at.h}px`;
    }
    if (!w || !h) return;
    const p = paintOf(this.root);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = p.bg;
    ctx.fillRect(0, 0, at.w, at.h);
    const o = s.editing.open;
    const shown = {
      hits: this.found(),
      open: o && o.sheet === sheet.id ? o.at : null,
      dpr,
    };
    for (const pane of at.panes) {
      ctx.save();
      ctx.beginPath();
      ctx.rect(pane.x, pane.y, pane.w, pane.h);
      ctx.clip();
      paintCells(ctx, at, pane, p, shown);
      paintFilter(ctx, at, pane, p);
      paintMarks(ctx, s, at, pane, p, this.drag, performance.now());
      ctx.restore();
    }
    ctx.fillStyle = p.strong;
    if (at.fx) ctx.fillRect(Math.round(at.side + at.fx) - 1, 0, 1, at.h);
    if (at.fy) ctx.fillRect(0, Math.round(HEAD + at.fy) - 1, at.w, 1);
    paintHeads(ctx, at, p, s.chart ? [] : s.sel.areas, dpr);
    paintGuides(ctx, at, this.drag, p);
    this.onDraw(at);
    clearTimeout(this.walk);
    if (s.clip && !matchMedia("(prefers-reduced-motion: reduce)").matches)
      this.walk = window.setTimeout(this.draw, 80);
  }

  private found() {
    const { find } = this.s;
    if (!find) return null;
    if (this.hits?.of !== find.hits)
      this.hits = { of: find.hits, set: new Set(find.hits.map((c) => `${c.r},${c.c}`)) };
    return this.hits.set;
  }

  // the least scrolling that brings a cell into view
  reveal({ r, c }: Cell) {
    const { sheet, view, zoom } = this.s;
    const at = this.measure();
    const { rowTrack, colTrack, frozen } = sheet;
    const [x, w] = [colTrack.start(c) * zoom, colTrack.sizeOf(c) * zoom];
    const [y, h] = [rowTrack.start(r) * zoom, rowTrack.sizeOf(r) * zoom];
    const near = (from: number, size: number, fixed: number, scroll: number, room: number) => {
      if (from < scroll + fixed) return Math.max(0, from - fixed);
      return from + size > scroll + room ? Math.min(from - fixed, from + size - room) : scroll;
    };
    if (c >= frozen.c) view.x = near(x, w, at.fx, view.x, at.w - at.side);
    if (r >= frozen.r) view.y = near(y, h, at.fy, view.y, at.h - HEAD);
    this.layout = this.measure();
    this.grow();
    if (this.shown === sheet.id) this.scroller.scrollTo(view.x, view.y);
    this.draw();
  }

  // a cell or an area in px of the page, for menus and fields
  place(b: Rect) {
    const { x, y, w, h } = this.layout.box(b);
    const root = this.root.getBoundingClientRect();
    return new DOMRect(root.x + x, root.y + y, w, h);
  }
}
