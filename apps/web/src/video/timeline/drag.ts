import type { TimelineView } from "./view";

const SLOP = 4;
const EDGE = 36;

export interface Drag {
  move: (e: PointerEvent) => void;
  // `ok` is false after Escape or when the browser took the pointer away
  end: (ok: boolean) => void;
  // the pointer went up without having moved
  click?: () => void;
}

// follows one press until it ends, scrolling the timeline when it reaches a side. what it answers
// ends it early, as if escape was pressed
export function drag(e: { clientX: number; clientY: number }, d: Drag, view?: TimelineView) {
  const { clientX: x0, clientY: y0 } = e;
  const box = view?.box();
  let last: PointerEvent | null = null;
  let raf = 0;
  const scroll = () => {
    raf = requestAnimationFrame(scroll);
    if (!last || !box || !view) return;
    const over =
      Math.min(0, last.clientX - box.left - EDGE) || Math.max(0, last.clientX - box.right + EDGE);
    if (!over) return;
    view.scrollBy(Math.max(-24, Math.min(24, over / 3)));
    d.move(last);
  };
  const move = (ev: PointerEvent) => {
    if (!last) {
      if (Math.hypot(ev.clientX - x0, ev.clientY - y0) < SLOP) return;
      raf = requestAnimationFrame(scroll);
    }
    last = ev;
    d.move(ev);
  };
  const stop = (ok: boolean) => {
    cancelAnimationFrame(raf);
    ac.abort();
    if (last) d.end(ok);
    else if (ok) d.click?.();
  };
  const ac = new AbortController();
  const on = { signal: ac.signal };
  window.addEventListener("pointermove", move, on);
  window.addEventListener("pointerup", () => stop(true), on);
  window.addEventListener("pointercancel", () => stop(false), on);
  window.addEventListener(
    "keydown",
    (ev) => {
      if (ev.key !== "Escape") return;
      ev.preventDefault();
      ev.stopPropagation();
      stop(false);
    },
    { signal: ac.signal, capture: true },
  );
  return () => stop(false);
}
