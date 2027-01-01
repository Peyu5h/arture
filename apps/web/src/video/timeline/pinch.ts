import type { TimelineView } from "./view";

// two fingers zoom the timeline about the spot between them
export function pinch(el: HTMLElement, view: TimelineView) {
  let apart = 0;
  const measure = ({ touches: [a, b] }: TouchEvent) =>
    a && b
      ? { mid: (a.clientX + b.clientX) / 2, apart: Math.abs(a.clientX - b.clientX) + 20 }
      : null;
  const start = (e: TouchEvent) => {
    apart = measure(e)?.apart ?? 0;
  };
  const move = (e: TouchEvent) => {
    const now = measure(e);
    if (!now || !apart) return;
    // or the page would zoom instead
    e.preventDefault();
    view.zoom(now.apart / apart, now.mid);
    apart = now.apart;
  };
  el.addEventListener("touchstart", start, { passive: true });
  el.addEventListener("touchmove", move, { passive: false });
  return () => {
    el.removeEventListener("touchstart", start);
    el.removeEventListener("touchmove", move);
  };
}
