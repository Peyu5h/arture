import type { CSSProperties } from "react";

// style helper for landing.css ramps: element animates from scene progress a over d, out at b
export function at(a: number, d = 0.06, b?: number) {
  return { "--a": a, "--d": d, ...(b === undefined ? {} : { "--b": b }) } as CSSProperties;
}
