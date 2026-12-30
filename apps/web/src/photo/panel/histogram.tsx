import { useEffect, useState } from "react";
import { input } from "../reading";
import type { Session } from "../session";

export type Counts = { r: Uint32Array; g: Uint32Array; b: Uint32Array; y: Uint32Array };

// how often every value comes up, from a small drawing of the picture
export function countsOf(px: Uint8ClampedArray): Counts {
  const [r, g, b, y] = Array.from({ length: 4 }, () => new Uint32Array(256));
  for (let i = 0; i < px.length; i += 4) {
    if (!px[i + 3]) continue;
    const [cr, cg, cb] = [px[i]!, px[i + 1]!, px[i + 2]!];
    r![cr]!++;
    g![cg]!++;
    b![cb]!++;
    y![Math.round(cr * 0.2126 + cg * 0.7152 + cb * 0.0722)]!++;
  }
  return { r: r!, g: g!, b: b!, y: y! };
}

// of what goes into the curves and levels of the active layer
export function useCounts(s: Session): Counts | null {
  const [counts, set] = useState<Counts | null>(null);
  useEffect(() => {
    let timer = 0;
    const later = () => {
      clearTimeout(timer);
      timer = window.setTimeout(() => {
        const px = input(s, 256);
        if (px) set(countsOf(px));
      }, 160);
    };
    later();
    const off = s.onDraw(later);
    return () => {
      off();
      clearTimeout(timer);
    };
  }, [s]);
  return counts;
}

// as an area in a box of 256 by 100; the few highest peaks may be cut so the rest can be seen
export function shapeOf(c: Uint32Array): string {
  const high = [...c].sort((a, b) => b - a)[4] || 1;
  const at = (v: number) => (100 - Math.min(1, Math.sqrt(v / high)) * 96).toFixed(1);
  return `M0 100${Array.from(c, (v, i) => `L${i} ${at(v)}`).join("")}L255 100Z`;
}
export function Histogram({ s }: { s: Session }) {
  const c = useCounts(s);
  return (
    <svg
      viewBox="0 0 255 100"
      preserveAspectRatio="none"
      role="img"
      aria-label="Histogram"
      className="block h-16 w-full rounded-xs bg-canvas"
    >
      {c &&
        (
          [
            [c.y, "var(--fg-muted)", 0.35],
            [c.r, "#e0564f", 0.5],
            [c.g, "#55a868", 0.5],
            [c.b, "#4c7fd6", 0.5],
          ] as const
        ).map(([v, fill, opacity]) => (
          <path key={fill} d={shapeOf(v)} fill={fill} opacity={opacity} />
        ))}
    </svg>
  );
}
