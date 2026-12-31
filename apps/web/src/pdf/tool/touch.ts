import { on } from "@/editor/on";
import type { PdfSession } from "../session";

type Spot = { x: number; y: number };
const between = (a: Spot, b: Spot) => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });

// fingers on the pages: one moves them where there is nothing to take hold of, two also make them
// larger and smaller, whatever tool there is
export function bindTouch(host: HTMLElement, s: PdfSession) {
  const { vp } = s;
  if (!vp) return () => {};
  const { canvas } = vp;
  const fingers = new Map<number, Spot>();
  // what the fingers hold: their middle and how far apart they are
  let held: { at: Spot; apart: number } | null = null;

  const grip = () => {
    const [a, b] = [...fingers.values()] as [Spot, Spot?];
    return b ? { at: between(a, b), apart: Math.hypot(a.x - b.x, a.y - b.y) } : { at: a, apart: 0 };
  };
  const mine = (e: PointerEvent) => {
    // the tools listen on the same element
    e.stopImmediatePropagation();
    e.preventDefault();
  };
  const down = (e: PointerEvent) => {
    if (e.pointerType !== "touch" || e.target !== canvas) return;
    const [first] = fingers;
    if (first && !held) {
      // it had begun to draw or to move something, and now only holds on
      const [pointerId, spot] = first;
      canvas.dispatchEvent(new PointerEvent("pointercancel", { pointerId, bubbles: true }));
      fingers.set(pointerId, spot);
    }
    fingers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    const free = vp.state.tool === "select" && !s.own && !vp.hitAt(e);
    if (fingers.size < 2 && (!free || vp.handleAt(vp.toWorld(e)))) return;
    mine(e);
    s.pick([]);
    s.engine.select([]);
    host.setPointerCapture(e.pointerId);
    held = grip();
  };
  const move = (e: PointerEvent) => {
    if (!fingers.has(e.pointerId)) return;
    fingers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (!held) return;
    mine(e);
    const now = grip();
    const { view } = vp;
    if (held.apart && now.apart) {
      const { left, top } = canvas.getBoundingClientRect();
      vp.zoomTo((view.zoom * now.apart) / held.apart, held.at.x - left, held.at.y - top);
    }
    view.x -= (now.at.x - held.at.x) / view.zoom;
    view.y -= (now.at.y - held.at.y) / view.zoom;
    held = now;
    vp.clamp();
    vp.follow();
    vp.invalidate();
  };
  const up = (e: PointerEvent) => {
    if (!fingers.delete(e.pointerId) || !held) return;
    mine(e);
    held = fingers.size ? grip() : null;
  };

  const early = { capture: true };
  const offs = [
    on(host, "pointerdown", down, early),
    on(host, "pointermove", move, early),
    on(host, "pointerup", up, early),
    on(host, "pointercancel", up, early),
  ];
  return () => {
    for (const off of offs) off();
  };
}
