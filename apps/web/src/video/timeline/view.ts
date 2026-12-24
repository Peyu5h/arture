// where the timeline is scrolled and how far it is zoomed, apart from the document
export const HEAD = 76;
export const RULER = 24;
const MIN = 0.005;
const MAX = 24;
const CHUNK = 512;

export interface ViewState {
  // css pixels for one frame
  scale: number;
  // the stretch worth drawing, in content pixels; it moves in steps so scrolling stays cheap
  from: number;
  to: number;
  // room for lanes on screen
  width: number;
  snap: boolean;
}

export class TimelineView {
  private state: ViewState = { scale: 3, from: 0, to: 2048, width: 1000, snap: true };
  private listeners = new Set<() => void>();
  private el: HTMLElement | null = null;
  // set while a zoom waits for the new width to be laid out
  private keep: { frame: number; x: number } | null = null;
  // until someone zooms, the whole edit is kept in view as it grows
  private auto = true;

  getState = () => this.state;
  subscribe = (l: () => void) => {
    this.listeners.add(l);
    return () => {
      this.listeners.delete(l);
    };
  };

  attach(el: HTMLElement) {
    this.el = el;
    const onScroll = () => this.measure();
    el.addEventListener("scroll", onScroll, { passive: true });
    const ro = new ResizeObserver(onScroll);
    ro.observe(el);
    return () => {
      el.removeEventListener("scroll", onScroll);
      ro.disconnect();
      this.el = null;
    };
  }

  private get width() {
    return this.state.width;
  }

  // the lanes on screen, without the column of track names
  box() {
    const b = this.el?.getBoundingClientRect();
    return b && { left: b.left + HEAD, right: b.right, top: b.top, bottom: b.bottom };
  }

  rows() {
    return [...(this.el?.querySelectorAll<HTMLElement>("[data-track]") ?? [])];
  }

  x = (frame: number) => frame * this.state.scale;

  frameAt(clientX: number) {
    if (!this.el) return 0;
    const box = this.el.getBoundingClientRect();
    return (clientX - box.left - HEAD + this.el.scrollLeft) / this.state.scale;
  }

  setSnap(snap: boolean) {
    this.set({ snap });
  }

  // keeps the frame under `clientX` still, or the middle when zooming from the keyboard
  zoom(factor: number, clientX?: number) {
    this.auto = false;
    this.zoomTo(this.state.scale * factor, clientX);
  }

  private zoomTo(scale: number, clientX?: number) {
    const next = Math.min(MAX, Math.max(MIN, scale));
    if (next === this.state.scale || !this.el) return;
    const box = this.el.getBoundingClientRect();
    const x = clientX ?? box.left + HEAD + this.width / 2;
    this.keep = { frame: this.frameAt(x), x: x - box.left - HEAD };
    this.set({ scale: next });
    this.measure();
  }

  // called once the zoomed content has its new width
  settle() {
    if (!this.keep || !this.el) return;
    this.el.scrollLeft = this.keep.frame * this.state.scale - this.keep.x;
    this.keep = null;
    this.measure();
  }

  fit(end: number, manual = true) {
    if (manual) this.auto = true;
    if (!this.auto || !end) return;
    const scale = Math.min(6, (this.width - 48) / end);
    this.keep = { frame: 0, x: 0 };
    this.set({ scale: Math.max(MIN, scale) });
    this.measure();
  }

  // turns the page when the playhead runs off the edge
  follow(frame: number) {
    if (!this.el) return;
    const x = this.x(frame) - this.el.scrollLeft;
    if (x < 0) this.el.scrollLeft = Math.max(0, this.x(frame) - 48);
    else if (x > this.width - 8) this.el.scrollLeft = this.x(frame) - 48;
  }

  scrollBy(dx: number) {
    if (this.el) this.el.scrollLeft += dx;
  }

  private measure() {
    if (!this.el) return;
    const at = this.el.scrollLeft;
    const from = Math.max(0, Math.floor(at / CHUNK - 1) * CHUNK);
    const to = Math.ceil((at + this.el.clientWidth) / CHUNK + 1) * CHUNK;
    const width = Math.max(100, this.el.clientWidth - HEAD);
    const s = this.state;
    if (from !== s.from || to !== s.to || width !== s.width) this.set({ from, to, width });
  }

  private set(patch: Partial<ViewState>) {
    this.state = { ...this.state, ...patch };
    for (const l of this.listeners) l();
  }
}
