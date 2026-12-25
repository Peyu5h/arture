"use client";

import { ReactLenis } from "lenis/react";
import "lenis/dist/lenis.css";
import { MotionConfig, useReducedMotion } from "motion/react";
import type { ReactNode } from "react";

// smooth wheel scrolling for the landing only; native on touch and reduced motion, where things
// also stop sliding and growing into place
export function Smooth({ children }: { children: ReactNode }) {
  const reduce = useReducedMotion();
  return (
    <MotionConfig reducedMotion="user">
      {!reduce && <ReactLenis root options={{ lerp: 0.1, anchors: true }} />}
      {children}
    </MotionConfig>
  );
}
