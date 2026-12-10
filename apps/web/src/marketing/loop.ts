"use client";

import { type AnimationSequence, useAnimate, useInView, useReducedMotion } from "motion/react";
import { useEffect, useState } from "react";

type Pt = { x: number; y: number };
export type Kit = {
  q: (s: string) => HTMLElement | null;
  point: (s: string, fx?: number, fy?: number) => Pt;
  go: (who: string, p: Pt, d?: number, at?: number | string) => AnimationSequence;
  press: (who: string, at?: string) => AnimationSequence;
  w: number;
  h: number;
};

export const hand = [0.45, 0, 0.2, 1] as const;
// zero-length step at the loop start: states a start value so every repeat begins clean
export const t0 = { duration: 0.01, at: 0 };

// loops a scripted demo while it is in view. the markup is the finished frame, which is
// what reduced motion shows; build() returns one sequence whose steps all name their start.
// targets are measured, so cursors land on real elements, and re-measured on resize.
export function useLoop(build: (k: Kit) => AnimationSequence, amount = 0.4) {
  const [scope, animate] = useAnimate<HTMLDivElement>();
  const inView = useInView(scope, { amount });
  const reduce = useReducedMotion();
  const [width, setWidth] = useState(0);

  useEffect(() => {
    // rounded so a drag-resize restarts the loop a few times, not every frame
    const ro = new ResizeObserver((es) =>
      setWidth(Math.round((es[0]?.contentRect.width ?? 0) / 40) * 40),
    );
    ro.observe(scope.current);
    return () => ro.disconnect();
  }, [scope]);

  // biome-ignore lint/correctness/useExhaustiveDependencies: build is a fresh closure each render; width restarts it
  useEffect(() => {
    if (!inView || !width || reduce) return;
    const root = scope.current;
    const o = root.getBoundingClientRect();
    const q = (s: string) => root.querySelector<HTMLElement>(`[data-s="${s}"]`);
    const point = (s: string, fx = 0.5, fy = 0.5) => {
      const r = q(s)?.getBoundingClientRect();
      return r
        ? { x: r.left - o.left + r.width * fx, y: r.top - o.top + r.height * fy }
        : { x: 0, y: 0 };
    };
    const spot = q("canvas");
    const sp = spot?.getBoundingClientRect();
    // a human move: overshoot a few px and settle; a dot grid marked data-s=canvas follows
    const go = (who: string, p: Pt, d = 0.8, at?: number | string): AnimationSequence => [
      [
        `[data-s=${who}]`,
        { x: [null, p.x + 5, p.x], y: [null, p.y + 4, p.y] },
        { duration: d, ease: hand, times: [0, 0.86, 1], ...(at !== undefined ? { at } : {}) },
      ],
      ...(sp
        ? ([
            [
              "[data-s=canvas]",
              { "--spot": `${p.x - (sp.left - o.left)}px ${p.y - (sp.top - o.top)}px` },
              { duration: d, ease: hand, at: "<" },
            ],
          ] as AnimationSequence)
        : []),
    ];
    const press = (who: string, at = "+0.12"): AnimationSequence => [
      [`[data-s=${who}]`, { scale: 0.86 }, { duration: 0.1, at }],
      [`[data-s=${who}]`, { scale: 1 }, { duration: 0.14 }],
    ];
    const run = animate(build({ q, point, go, press, w: o.width, h: o.height }), {
      repeat: Number.POSITIVE_INFINITY,
    });
    return () => run.stop();
  }, [inView, reduce, width, animate, scope]);

  return scope;
}
