import { useEffect, useRef } from "react";
import type { Session } from "../session";

// the outline that is being drawn, in px of the window
export function Outline({ s }: { s: Session }) {
  const svg = useRef<SVGSVGElement>(null);
  useEffect(() => {
    const put = () => {
      const el = svg.current;
      if (!el) return;
      const { sketch, camera } = s;
      el.style.display = sketch ? "" : "none";
      if (!sketch) return;
      const at = sketch.spots.map(camera.toWindow);
      let d = "";
      if (sketch.shape === "line")
        d = `M${at.map((p) => `${p.x} ${p.y}`).join("L")}${at.length < 2 ? "h.01" : ""}`;
      else {
        const [a, b] = [at[0]!, at.at(-1)!];
        const [w, h] = [Math.abs(b.x - a.x), Math.abs(b.y - a.y)];
        const [x, y] = [Math.min(a.x, b.x), Math.min(a.y, b.y)];
        d =
          sketch.shape === "box"
            ? `M${x} ${y}h${w}v${h}h${-w}Z`
            : `M${x} ${y + h / 2}a${w / 2} ${h / 2} 0 1 0 ${w} 0a${w / 2} ${h / 2} 0 1 0 ${-w} 0Z`;
      }
      const wide = sketch.wide * camera.zoom;
      for (const p of el.children) {
        p.setAttribute("d", d);
        if (wide) p.setAttribute("stroke-width", String(wide));
      }
    };
    put();
    return s.onDraw(put);
  }, [s]);
  const line = { fill: "none", strokeLinecap: "round", strokeLinejoin: "round" } as const;
  return (
    <svg ref={svg} aria-hidden className="pointer-events-none absolute inset-0 size-full">
      {s.tool === "sweep" ? (
        <path {...line} stroke="var(--selection)" opacity={0.4} />
      ) : (
        <>
          <path {...line} stroke="#000" strokeWidth={1} />
          <path {...line} stroke="#fff" strokeWidth={1} strokeDasharray="4 4" />
        </>
      )}
    </svg>
  );
}
