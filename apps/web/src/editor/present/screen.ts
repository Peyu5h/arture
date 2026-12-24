import type { Engine } from "@arture/engine";
import type { Transition } from "@arture/schema";
import { onFontLoad } from "@/lib/font-catalogue";
import { images } from "@/lib/images";
import { slidesOf, step, transitionOf } from "./deck";
import { drawSlide } from "./draw";
import { slidesReady } from "./ready";
import type { Show } from "./show";

const still = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
const ease = { duration: 420, easing: "cubic-bezier(0.3, 0, 0.1, 1)", fill: "both" } as const;

// the canvas on show and, drawn before anyone asks for them, the ones either side of it
class Screen {
  private drawn = new Map<string, HTMLCanvasElement>();
  private on = "";
  private moving: Animation[] = [];
  private timer = 0;

  constructor(
    private host: HTMLElement,
    private engine: Engine,
  ) {}

  private draw(id: string) {
    let c = this.drawn.get(id);
    if (!c) {
      c = document.createElement("canvas");
      drawSlide(this.engine, id, c, this.host.clientWidth, this.host.clientHeight);
      this.drawn.set(id, c);
    }
    return c;
  }

  private settle() {
    for (const a of this.moving) a.cancel();
    this.moving = [];
    this.host.replaceChildren(this.draw(this.on));
  }

  private ahead() {
    const slides = slidesOf(this.engine);
    const near = [step(slides, this.on, 1), step(slides, this.on, -1)].filter((x) => x !== null);
    for (const id of this.drawn.keys())
      if (id !== this.on && !near.includes(id)) this.drawn.delete(id);
    const next = () => {
      const id = near.find((x) => !this.drawn.has(x));
      if (!id) return;
      this.draw(id);
      this.timer = window.setTimeout(next, 30);
    };
    clearTimeout(this.timer);
    this.timer = window.setTimeout(next, this.moving.length ? ease.duration + 30 : 30);
  }

  show(id: string, how: Transition | "none", by: number) {
    if (id === this.on) return;
    const from = this.on ? this.draw(this.on) : null;
    if (from) this.settle();
    this.on = id;
    const to = this.draw(id);
    if (!from || how === "none" || still()) this.settle();
    else {
      this.host.append(to);
      const side = (n: number) => ({
        transform: `translateX(${n * by * this.host.clientWidth}px)`,
      });
      this.moving =
        how === "fade"
          ? [to.animate([{ opacity: 0 }, { opacity: 1 }], { ...ease, duration: 280 })]
          : [from.animate([side(0), side(-1)], ease), to.animate([side(1), side(0)], ease)];
      this.moving[0]!.onfinish = () => this.settle();
    }
    this.ahead();
  }

  redraw = () => {
    this.drawn.clear();
    if (!this.on) return;
    this.settle();
    this.ahead();
  };

  stop() {
    clearTimeout(this.timer);
    for (const a of this.moving) a.cancel();
  }
}

// draws the show into `host` for as long as it is on; `onReady` when the first slide is up
export function runScreen(host: HTMLElement, show: Show, onReady: () => void) {
  const { engine } = show;
  const screen = new Screen(host, engine);
  let at = "";
  let frame = 0;
  let offs: (() => void)[] = [() => screen.stop(), () => cancelAnimationFrame(frame)];
  let over = false;
  const paint = () => {
    const slides = slidesOf(engine);
    const place = (id: string) => slides.findIndex((s) => s.id === id);
    const to = show.view.at;
    if (to === at || place(to) < 0) return;
    screen.show(to, transitionOf(slides), place(to) > place(at) ? 1 : -1);
    at = to;
  };
  // several pictures arriving together make one drawing
  const again = () => {
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(screen.redraw);
  };
  const first = show.view.at;
  void slidesReady(engine, [first, step(slidesOf(engine), first, 1)]).then(() => {
    if (over) return;
    paint();
    onReady();
    const size = () => `${host.clientWidth} ${host.clientHeight}`;
    let drawn = size();
    const ro = new ResizeObserver(() => {
      if (size() === drawn) return;
      drawn = size();
      again();
    });
    ro.observe(host);
    offs = [
      ...offs,
      () => ro.disconnect(),
      show.subscribe(paint),
      engine.store.subscribe(again),
      images.onLoad(again),
      onFontLoad(again),
    ];
    void images.ready(engine);
  });
  return () => {
    over = true;
    for (const off of offs) off();
  };
}
