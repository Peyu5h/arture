import type { GridView } from "./grid";
import { HEAD } from "./layout";

export const local = (view: GridView, e: { clientX: number; clientY: number }) => {
  const b = view.root.getBoundingClientRect();
  return [e.clientX - b.x, e.clientY - b.y] as const;
};

// follows the pointer until it is let go, and scrolls when it leaves the edges
export function follow(
  view: GridView,
  e: PointerEvent,
  on: (x: number, y: number) => void,
  done: (ok: boolean) => void,
) {
  const { scroller } = view;
  let last = local(view, e);
  let frame = 0;
  const tick = () => {
    const [x, y] = last;
    const { w, h, side, fx, fy } = view.layout;
    const over = (v: number, from: number, to: number) =>
      v < from ? v - from : v > to ? v - to : 0;
    const dx = over(x, side + fx, w - 4);
    const dy = over(y, HEAD + fy, h - 4);
    if (dx || dy) {
      scroller.scrollBy(dx * 0.4, dy * 0.4);
      on(x, y);
    }
    frame = requestAnimationFrame(tick);
  };
  const moved = (m: PointerEvent) => {
    last = local(view, m);
    on(...last);
  };
  const stop = (ok: boolean) => {
    cancelAnimationFrame(frame);
    removeEventListener("pointermove", moved);
    removeEventListener("pointerup", up);
    removeEventListener("pointercancel", lost);
    removeEventListener("keydown", key, true);
    done(ok);
    view.draw();
  };
  const up = () => stop(true);
  const lost = () => stop(false);
  const key = (k: KeyboardEvent) => {
    if (k.key !== "Escape") return;
    k.stopPropagation();
    stop(false);
  };
  addEventListener("pointermove", moved);
  addEventListener("pointerup", up);
  addEventListener("pointercancel", lost);
  addEventListener("keydown", key, true);
  frame = requestAnimationFrame(tick);
}
