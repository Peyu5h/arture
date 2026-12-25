"use client";

import {
  type AnimationOptions,
  type AnimationPlaybackControls,
  animate,
  type DOMKeyframesDefinition,
  useInView,
  useReducedMotion,
} from "motion/react";
import { useEffect, useRef } from "react";

type Pt = { x: number; y: number };
type Spot = string | Element | Pt;
export const hand = [0.45, 0, 0.2, 1] as const;
const STOPPED = Symbol("stopped");

// what a demo script can do. every place is measured when the cursor sets off, so it lands on
// the real thing at any size, and a press happens only once it is there
export class Stage {
  private running = new Set<AnimationPlaybackControls>();
  private gone = false;
  constructor(
    readonly root: HTMLElement,
    // everything in a script this much quicker than written
    private speed = 1,
  ) {}

  stop() {
    this.gone = true;
    for (const a of this.running) a.stop();
  }
  el(id: string) {
    return this.root.querySelector<HTMLElement>(`[data-s="${id}"]`);
  }
  all(prefix: string) {
    return [...this.root.querySelectorAll<HTMLElement>(`[data-s^="${prefix}"]`)];
  }
  // hidden at this size, a part of the scene is left out
  shows(id: string) {
    return !!this.el(id)?.getClientRects().length;
  }
  // places are read as if the scene lay flat, whichever way it is tilted right now
  private flat<T>(read: () => T) {
    const tilt = this.root.closest<HTMLElement>(".tilt");
    if (tilt) tilt.style.transform = "none";
    const v = read();
    if (tilt) tilt.style.transform = "";
    return v;
  }
  box(at: string | Element) {
    const el = typeof at === "string" ? this.el(at) : at;
    const [o, r] = this.flat(() =>
      [this.root, el ?? this.root].map((e) => e.getBoundingClientRect()),
    );
    return { x: r!.left - o!.left, y: r!.top - o!.top, w: r!.width, h: r!.height };
  }
  spot(at: Spot, fx = 0.5, fy = 0.5): Pt {
    if (typeof at === "object" && "x" in at && !(at instanceof Element)) return at;
    const b = this.box(at as string | Element);
    return { x: b.x + b.w * fx, y: b.y + b.h * fy };
  }

  async to(
    target: string | Element | Element[],
    frames: DOMKeyframesDefinition,
    options?: AnimationOptions,
  ) {
    if (this.gone) throw STOPPED;
    const el = typeof target === "string" ? this.el(target) : target;
    if (!el || (Array.isArray(el) && !el.length)) return;
    const duration = (options?.duration ?? 0.35) / this.speed;
    const run = animate(el, frames, { ease: hand, ...options, duration });
    this.running.add(run);
    await run;
    this.running.delete(run);
    if (this.gone) throw STOPPED;
  }
  set(target: string | Element | Element[], frames: DOMKeyframesDefinition) {
    void this.to(target, frames, { duration: 0 }).catch(() => {});
  }
  hide(...ids: string[]) {
    for (const id of ids) this.set(id, { opacity: 0 });
  }
  come(id: string, y = 10) {
    return this.to(id, { opacity: [0, 1], y: [y, 0] }, { ease: "easeOut" });
  }
  // a line goes down the page while it is looked at
  async scan(id = "scan") {
    this.set(id, { top: "0%", opacity: 1 });
    await this.to(id, { top: "100%" }, { duration: 1.3 });
    this.hide(id);
  }
  // a number over time, for typing and counters
  async count(from: number, to: number, duration: number, each: (v: number) => void) {
    if (this.gone) throw STOPPED;
    const run = animate(from, to, {
      duration: duration / this.speed,
      ease: "linear",
      onUpdate: each,
    });
    this.running.add(run);
    await run;
    this.running.delete(run);
    if (this.gone) throw STOPPED;
    each(to);
  }
  wait(seconds: number) {
    return this.count(0, 1, seconds, () => {});
  }
  type(id: string, text: string, perSecond = 22) {
    const el = this.el(id);
    return this.count(0, text.length, text.length / perSecond, (v) => {
      if (el) el.textContent = text.slice(0, Math.round(v));
    });
  }

  // cursors
  async go(who: string, at: Spot, fx?: number, fy?: number, duration?: number) {
    const el = this.el(who);
    if (!el) return;
    const to = this.spot(at, fx, fy);
    const from = this.spot(el, 0, 0);
    const far = Math.hypot(to.x - from.x, to.y - from.y);
    // the two directions ease apart, so the way there bends like a hand's
    await this.to(el, to, {
      duration: duration ?? Math.min(0.95, 0.3 + far / 900),
      x: { ease: [0.5, 0, 0.2, 1] },
      y: { ease: [0.3, 0.3, 0.2, 1] },
    });
  }
  async click(who: string, at?: Spot, fx?: number, fy?: number) {
    if (at) await this.go(who, at, fx, fy);
    const hit = typeof at === "string" ? this.el(at) : null;
    const ring = this.el(who)?.querySelector("[data-ring]");
    const tip = this.el(who)?.querySelector("[data-tip]");
    if (ring)
      void this.to(ring, { scale: [0.2, 1.5], opacity: [0.9, 0] }, { duration: 0.45 }).catch(
        () => {},
      );
    if (tip) await this.to(tip, { scale: 0.82 }, { duration: 0.08 });
    hit?.setAttribute("data-pressed", "");
    if (tip) await this.to(tip, { scale: 1 }, { duration: 0.12 });
    hit?.removeAttribute("data-pressed");
  }
  // the cursor goes along a drawn line while the line appears under it
  async trace(who: string, line: string, duration: number) {
    const path = this.el(line) as unknown as SVGPathElement | null;
    const cursor = this.el(who);
    if (!path || !cursor) return;
    const [m, o] = this.flat(
      () => [path.getScreenCTM()!, this.root.getBoundingClientRect()] as const,
    );
    const length = path.getTotalLength();
    const points = Array.from({ length: 41 }, (_, i) => {
      const p = path.getPointAtLength((length * i) / 40).matrixTransform(m);
      return { x: p.x - o.left, y: p.y - o.top };
    });
    await this.go(who, points[0]!);
    this.set(path, { opacity: 1 });
    await Promise.all([
      this.to(path, { strokeDashoffset: [1, 0] }, { duration, ease: "linear" }),
      this.to(
        cursor,
        { x: points.map((p) => p.x), y: points.map((p) => p.y) },
        { duration, ease: "linear" },
      ),
    ]);
  }
  // an outline around whatever is chosen, measured from it
  frame(id: string, at: string, pad = 4) {
    const el = this.el(id);
    const parent = el?.offsetParent;
    if (!el || !parent) return;
    const [b, p] = [this.box(at), this.box(parent)];
    Object.assign(el.style, {
      left: `${b.x - p.x - pad}px`,
      top: `${b.y - p.y - pad}px`,
      width: `${b.w + pad * 2}px`,
      height: `${b.h + pad * 2}px`,
    });
  }
}

// plays a script while its scene is on screen, over and over or once each time it comes into
// view. the markup is the finished picture, which is what reduced motion keeps
export function useScript(
  script: (s: Stage) => Promise<void>,
  { amount = 0.35, speed = 1, once = false } = {},
) {
  const ref = useRef<HTMLDivElement>(null);
  const seen = useInView(ref, { amount });
  const still = useReducedMotion();
  const latest = useRef(script);
  latest.current = script;
  useEffect(() => {
    if (!seen || still || !ref.current) return;
    const stage = new Stage(ref.current, speed);
    const run = async () => {
      do await latest.current(stage);
      while (!once);
    };
    run().catch((e) => {
      if (e !== STOPPED) throw e;
    });
    return () => stage.stop();
  }, [seen, still, speed, once]);
  return ref;
}
