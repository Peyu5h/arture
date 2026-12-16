"use client";

import { useInView, useReducedMotion } from "motion/react";
import { type RefObject, useEffect, useState } from "react";

// seconds into a looping scene, paused off screen; reduced motion holds the finished frame
export function useLoop(
  el: RefObject<HTMLElement | null>,
  loop: number,
  first: number,
  done: number,
) {
  const still = useReducedMotion();
  const seen = useInView(el, { margin: "0px 0px -15% 0px" });
  const [t, setT] = useState(first);
  useEffect(() => {
    if (still || !seen) return;
    let last = performance.now();
    const id = setInterval(() => {
      const now = performance.now();
      const dt = (now - last) / 1000;
      last = now;
      setT((v) => (v + dt) % loop);
    }, 50);
    return () => clearInterval(id);
  }, [still, seen, loop]);
  return still ? done : t;
}

// a hand never rests still: two slow waves per axis, different per seed
// rounded so server and browser print the same numbers
export function drift(t: number, seed: number): [number, number] {
  const r = (v: number) => Math.round(v * 100) / 100;
  return [
    r(Math.sin(t * 0.9 + seed * 2.1) * 0.9 + Math.sin(t * 2.3 + seed) * 0.35),
    r(Math.cos(t * 0.7 + seed * 1.3) * 0.7 + Math.sin(t * 1.9 + seed * 3) * 0.3),
  ];
}
