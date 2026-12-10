"use client";

import { ReactLenis } from "lenis/react";
import "lenis/dist/lenis.css";
import { useReducedMotion } from "motion/react";

// smooth wheel scrolling for the landing only; native on touch and reduced motion
export function Smooth() {
  const reduce = useReducedMotion();
  if (reduce) return null;
  return <ReactLenis root options={{ lerp: 0.1, anchors: true }} />;
}
