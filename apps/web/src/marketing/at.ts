import type { CSSProperties } from "react";

// style helper for the landing.css ramp: the element comes in from scene progress a over d
export function at(a: number, d = 0.06) {
  return { "--a": a, "--d": d } as CSSProperties;
}
