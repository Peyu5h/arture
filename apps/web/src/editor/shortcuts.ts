import type { Engine } from "@arture/engine";
import { duplicate, remove, reorder } from "./actions";
import type { Viewport } from "./viewport";

export function shortcut(e: KeyboardEvent, vp: Viewport, engine: Engine, pageId: string) {
  const mod = e.metaKey || e.ctrlKey;
  const k = e.key.toLowerCase();
  const sel = engine.selected;
  if (mod && k === "z") {
    e.preventDefault();
    if (e.shiftKey) engine.history.redo();
    else engine.history.undo();
  } else if (mod && k === "y") {
    e.preventDefault();
    engine.history.redo();
  } else if (mod && (k === "=" || k === "+")) {
    e.preventDefault();
    vp.zoomTo(vp.zoom * 1.25);
  } else if (mod && k === "-") {
    e.preventDefault();
    vp.zoomTo(vp.zoom / 1.25);
  } else if (mod && k === "0") {
    e.preventDefault();
    vp.zoomTo(1);
  } else if (e.shiftKey && k === "1") vp.fit();
  else if (mod && k === "a") {
    e.preventDefault();
    engine.select(engine.store.childIds(pageId));
  } else if (mod && k === "d") {
    e.preventDefault();
    duplicate(vp, engine);
  } else if (mod && (k === "]" || k === "[")) {
    e.preventDefault();
    reorder(
      vp,
      engine,
      k === "]" ? (e.shiftKey ? "front" : "forward") : e.shiftKey ? "back" : "backward",
    );
  } else if (k === "delete" || k === "backspace") remove(vp, engine);
  else if (k.startsWith("arrow") && sel.length) {
    e.preventDefault();
    const step = e.shiftKey ? 10 : 1;
    const [dx, dy] = {
      arrowleft: [-step, 0],
      arrowright: [step, 0],
      arrowup: [0, -step],
      arrowdown: [0, step],
    }[k] ?? [0, 0];
    vp.apply(
      "Nudge",
      sel.map((id) => {
        const n = engine.store.get(id)!;
        return { op: "update", id, props: { x: n.x + dx!, y: n.y + dy! } };
      }),
    );
  } else if (k === "escape") engine.select([]);
  else if (!mod && !e.altKey) {
    const tool = (
      { v: "select", f: "frame", r: "rect", o: "ellipse", t: "text", h: "hand" } as const
    )[k as "v"];
    if (tool) vp.setTool(tool);
  }
}
