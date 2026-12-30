import { useEffect, useRef } from "react";
import type { Session } from "../session";
import { PAINTS } from "../tools";

// how large the brush is, under the pointer, and where a copy is taken from
export function Ring({ s }: { s: Session }) {
  const ring = useRef<HTMLDivElement>(null);
  const cross = useRef<HTMLDivElement>(null);
  const shown = PAINTS.has(s.tool);
  useEffect(() => {
    const el = ring.current;
    const box = el?.parentElement;
    if (!shown || !el || !box) return;
    let at: { x: number; y: number } | null = null;
    const put = () => {
      const d = Math.max(3, s.brush.size * s.camera.zoom);
      el.hidden = !at;
      if (at) el.style.transform = `translate(${at.x - d / 2}px, ${at.y - d / 2}px)`;
      el.style.width = el.style.height = `${d}px`;
      const mark = cross.current;
      if (!mark) return;
      mark.hidden = s.tool !== "clone" || !s.source;
      if (!s.source) return;
      const from = at && s.shift ? s.camera.toPicture(at) : null;
      const spot = from && s.shift ? { x: from.x + s.shift.x, y: from.y + s.shift.y } : s.source;
      const { x, y } = s.camera.toWindow(spot);
      mark.style.transform = `translate(${x - 8}px, ${y - 8}px)`;
    };
    const ac = new AbortController();
    const on = { signal: ac.signal };
    const move = (e: PointerEvent) => {
      const b = box.getBoundingClientRect();
      at = { x: e.clientX - b.x, y: e.clientY - b.y };
      put();
    };
    box.addEventListener("pointermove", move, on);
    box.addEventListener("pointerdown", move, on);
    box.addEventListener(
      "pointerleave",
      () => {
        at = null;
        put();
      },
      on,
    );
    put();
    const off = s.onDraw(put);
    return () => {
      off();
      ac.abort();
    };
  }, [s, shown]);
  if (!shown) return null;
  return (
    <>
      <div
        ref={ring}
        hidden
        className="pointer-events-none absolute top-0 left-0 rounded-full border border-white outline-1 outline-black/60"
      />
      <div
        ref={cross}
        hidden
        className="pointer-events-none absolute top-0 left-0 size-4 before:absolute before:inset-x-0 before:top-[7px] before:h-0.5 before:bg-white before:outline-1 before:outline-black/60 after:absolute after:inset-y-0 after:left-[7px] after:w-0.5 after:bg-white after:outline-1 after:outline-black/60"
      />
    </>
  );
}
