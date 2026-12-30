import { useEffect, useRef } from "react";
import type { Session } from "../session";
import { pullCut } from "./crop";
import { cursorOf, PULLS } from "./geometry";

// the box round what stays of the picture
export function Cropping({ s }: { s: Session }) {
  const el = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const put = () => {
      const { cut, camera } = s;
      if (!cut || !el.current) return;
      const { x, y } = camera.toWindow(cut.box);
      const { style } = el.current;
      style.transform = `translate(${x}px, ${y}px)`;
      style.width = `${cut.box.w * camera.zoom}px`;
      style.height = `${cut.box.h * camera.zoom}px`;
    };
    put();
    return s.onDraw(put);
  }, [s]);
  return (
    <div
      ref={el}
      data-crop
      data-own
      onPointerDown={(e) => {
        if (e.button) return;
        pullCut(s, null, e);
      }}
      className="absolute top-0 left-0 cursor-move outline-1 outline-white ring-1 ring-black/40"
    >
      {[1, 2].map((n) => (
        <span
          key={`x${n}`}
          className="pointer-events-none absolute inset-y-0 w-px bg-white/40"
          style={{ left: `${(n * 100) / 3}%` }}
        />
      ))}
      {[1, 2].map((n) => (
        <span
          key={`y${n}`}
          className="pointer-events-none absolute inset-x-0 h-px bg-white/40"
          style={{ top: `${(n * 100) / 3}%` }}
        />
      ))}
      {PULLS.map((p) => (
        <span
          key={p.join()}
          data-pull={p.join()}
          onPointerDown={(e) => {
            if (e.button) return;
            e.stopPropagation();
            pullCut(s, p, e);
          }}
          className="absolute size-3 -translate-1/2 rounded-[2px] border border-black/60 bg-white after:absolute after:-inset-2.5"
          style={{
            left: `${(p[0] + 1) * 50}%`,
            top: `${(p[1] + 1) * 50}%`,
            cursor: cursorOf(p, 0),
          }}
        />
      ))}
    </div>
  );
}
