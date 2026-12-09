"use client";

import { type ComponentProps, useEffect, useRef } from "react";

// one passive rAF scroll listener writes --p (0..1) on every mounted scene
const scenes = new Map<HTMLElement, "pin" | "pass">();
let frame = 0;

function update() {
  frame = 0;
  const vh = innerHeight;
  const reads = [...scenes].map(([el, mode]) => [el, mode, el.getBoundingClientRect()] as const);
  for (const [el, mode, r] of reads) {
    const raw =
      mode === "pin" ? -r.top / Math.max(1, r.height - vh) : (vh - r.top) / (vh + r.height);
    const v = Math.min(1, Math.max(0, raw)).toFixed(3);
    if (el.dataset.p !== v) {
      el.dataset.p = v;
      el.style.setProperty("--p", v);
    }
  }
}

function schedule() {
  if (!frame) frame = requestAnimationFrame(update);
}

export function Scene({
  track = "pin",
  ...props
}: ComponentProps<"section"> & { track?: "pin" | "pass" }) {
  const ref = useRef<HTMLElement>(null);
  useEffect(() => {
    const el = ref.current!;
    if (
      matchMedia("(prefers-reduced-motion: reduce)").matches ||
      (track === "pin" && matchMedia("(max-width: 767px)").matches)
    ) {
      el.style.setProperty("--p", "1");
      return;
    }
    scenes.set(el, track);
    if (scenes.size === 1) {
      addEventListener("scroll", schedule, { passive: true });
      addEventListener("resize", schedule);
    }
    schedule();
    return () => {
      scenes.delete(el);
      if (!scenes.size) {
        removeEventListener("scroll", schedule);
        removeEventListener("resize", schedule);
      }
    };
  }, [track]);
  return <section ref={ref} data-scene {...props} />;
}
