import { canMove, holds } from "@arture/photo";
import { on } from "@/editor/on";
import { taken } from "@/lib/keys";
import { drag } from "@/video/timeline/drag";
import { corner, frame, howOf, lasso, sweep } from "../choose/shapes";
import { isText, shape, type } from "../node/make";
import { gradient, pour, wand } from "../paint/pour";
import { stroke } from "../paint/stroke";
import type { Session } from "../session";
import { PAINTS, type ToolId } from "../tools";
import { carry, type Guides, type Locate, layerAt } from "./move";

type Press = { clientX: number; clientY: number };
// what the pointer looks like over the picture
const CURSORS = {
  move: "default",
  text: "text",
  crop: "grab",
  hand: "grab",
  pick: "crosshair",
  zoom: "zoom-in",
};
const hex = (px: ArrayLike<number>) =>
  `#${[px[0]!, px[1]!, px[2]!].map((v) => v.toString(16).padStart(2, "0")).join("")}`;

export function locate(s: Session, el: Element): Locate {
  return (e) => {
    const b = el.getBoundingClientRect();
    return s.camera.toPicture({ x: e.clientX - b.x, y: e.clientY - b.y });
  };
}

// presses, wheels and fingers on the picture
export function bindStage(s: Session, el: HTMLElement, guide: (g: Guides | null) => void) {
  const at = locate(s, el);
  const fingers = new Map<number, Press>();
  let stop: (() => void) | undefined;
  let space = false;
  const cursor = () => {
    const by: Partial<Record<string, string>> = CURSORS;
    const own = by[s.tool] ?? (PAINTS.has(s.tool) && !s.sourcing ? "none" : "crosshair");
    el.style.cursor = space ? "grab" : own;
  };

  const pan = (e: Press) => {
    let last = e;
    el.style.cursor = "grabbing";
    const step = (to: Press) => {
      s.camera.pan(to.clientX - last.clientX, to.clientY - last.clientY);
      last = to;
    };
    return drag(e, { move: step, end: cursor, click: cursor });
  };
  const move = (e: PointerEvent) => {
    const spot = at(e);
    const { layer } = s;
    const under = layerAt(s, spot);
    // what is chosen can be moved from under others; anything else is chosen first
    const own = canMove(layer) && holds(layer, spot);
    if (!own && under) s.pick(under.id);
    const now = s.layer;
    if (own || (under && canMove(now))) return carry(s, now!, e, guide);
    return pan(e);
  };
  const zoom = (e: PointerEvent) => {
    const b = el.getBoundingClientRect();
    const by = e.altKey ? 1 / 1.6 : 1.6;
    s.camera.zoomTo(s.camera.zoom * by, { x: e.clientX - b.x, y: e.clientY - b.y });
    return undefined;
  };
  const pick = (e: PointerEvent) => {
    const take = (ev: Press) => {
      const { x, y } = at(ev);
      const view = { x: Math.floor(x), y: Math.floor(y), zoom: 1, w: 1, h: 1 };
      const px = s.renderer?.read(view);
      if (px?.[3]) s.setColors([hex(px), s.colors[1]]);
    };
    take(e);
    return drag(e, { move: take, end: () => undefined });
  };

  const clone = (e: PointerEvent) => {
    if (!e.altKey && !s.sourcing) return stroke(s, e, at);
    s.copyFrom(at(e));
    return undefined;
  };
  // once it is let go, as a press takes the focus away from the field again
  const text = (e: PointerEvent) => {
    const go = () => void type(s, at(e));
    return drag(e, { move: () => undefined, end: (ok) => ok && go(), click: go });
  };
  const looking = "Looking for the colour";
  // what a press begins, and how to call it off again
  const tools: Record<ToolId, (e: PointerEvent) => (() => void) | undefined> = {
    move,
    zoom,
    pick,
    text,
    clone,
    crop: pan,
    hand: pan,
    frame: (e) => frame(s, e, at),
    lasso: (e) => (s.corners ? corner : lasso)(s, e, at),
    sweep: (e) => sweep(s, e, at),
    wand: (e) => void s.work(looking, () => wand(s, at(e), howOf(s, e))),
    bucket: (e) => void s.work(looking, () => pour(s, at(e))),
    brush: (e) => stroke(s, e, at),
    eraser: (e) => stroke(s, e, at),
    heal: (e) => stroke(s, e, at),
    retouch: (e) => stroke(s, e, at),
    shape: (e) => shape(s, e, at),
    gradient: (e) => gradient(s, e, at),
  };

  const down = (e: PointerEvent) => {
    if (e.pointerType === "touch") fingers.set(e.pointerId, e);
    if (fingers.size === 2) {
      stop?.();
      stop = undefined;
      return;
    }
    // handles that lie on the picture follow their own presses
    const own = e.target instanceof Element && e.target.closest("[data-own]");
    if (fingers.size > 2 || s.photo.empty || own) return;
    if (e.button === 1 || (e.button === 0 && (space || s.busy))) {
      e.preventDefault();
      stop = pan(e);
    } else if (e.button === 0) stop = tools[s.tool](e);
  };
  // two fingers move and scale at once
  const pinch = (e: PointerEvent) => {
    const was = fingers.get(e.pointerId);
    if (!was || fingers.size !== 2) return;
    const other = [...fingers.values()].find((p) => p !== was)!;
    const far = (p: Press) => Math.hypot(p.clientX - other.clientX, p.clientY - other.clientY);
    const b = el.getBoundingClientRect();
    s.camera.pan((e.clientX - was.clientX) / 2, (e.clientY - was.clientY) / 2);
    s.camera.zoomTo((s.camera.zoom * far(e)) / Math.max(1, far(was)), {
      x: (e.clientX + other.clientX) / 2 - b.x,
      y: (e.clientY + other.clientY) / 2 - b.y,
    });
    fingers.set(e.pointerId, e);
  };
  const hover = (e: PointerEvent) => {
    const { sketch } = s;
    if (s.corners && sketch) s.draw({ ...sketch, spots: [...sketch.spots.slice(0, -1), at(e)] });
  };
  const lift = (e: PointerEvent) => void fingers.delete(e.pointerId);
  const wheel = (e: WheelEvent) => {
    e.preventDefault();
    if (s.photo.empty) return;
    const k = e.deltaMode ? 16 : 1;
    if (!e.ctrlKey && !e.metaKey) return s.camera.pan(-e.deltaX * k, -e.deltaY * k);
    const b = el.getBoundingClientRect();
    const by = Math.exp(-Math.max(-60, Math.min(60, e.deltaY * k)) * 0.01);
    s.camera.zoomTo(s.camera.zoom * by, { x: e.clientX - b.x, y: e.clientY - b.y });
  };
  const key = (held: boolean) => (e: KeyboardEvent) => {
    if (e.code !== "Space" || e.repeat || (held && taken(e.target, e.code))) return;
    // a button that was reached by keyboard is pressed by it
    if (held && e.target instanceof HTMLButtonElement && e.target.matches(":focus-visible")) return;
    if (held) e.preventDefault();
    space = held;
    cursor();
  };
  cursor();
  const offs = [
    s.subscribe(cursor),
    on(el, "pointerdown", down),
    on(el, "pointermove", hover),
    on(window, "pointermove", pinch),
    on(window, "pointerup", lift),
    on(window, "pointercancel", lift),
    on(el, "dblclick", (e) => {
      const l = s.tool === "move" ? layerAt(s, at(e)) : undefined;
      if (isText(l)) s.type(l.id);
    }),
    on(el, "wheel", wheel, { passive: false }),
    on(window, "keydown", key(true)),
    on(window, "keyup", key(false)),
    on(window, "blur", () => {
      space = false;
      fingers.clear();
      cursor();
    }),
  ];
  return () => {
    stop?.();
    for (const off of offs) off();
  };
}
