import type { Engine } from "@arture/engine";
import { COMMANDS, type Ctx, matches } from "./commands";
import { typing } from "./on";
import type { Viewport } from "./viewport";

// copy, cut and paste stay native so the system clipboard events fire
const NATIVE = new Set(["copy", "cut", "paste"]);

// a slider keeps the arrow keys but has no shortcuts, so undo works right after moving one
const shortcutOnSlider = (e: KeyboardEvent) =>
  (e.metaKey || e.ctrlKey) && e.target instanceof HTMLInputElement && e.target.type === "range";

export function bindCommands(ctx: () => Ctx | null) {
  const onKey = (e: KeyboardEvent) => {
    const c = ctx();
    if (!c || e.defaultPrevented || (typing(e.target) && !shortcutOnSlider(e))) return;
    const cmd = COMMANDS.find((k) => k.keys && !NATIVE.has(k.id) && matches(e, k.keys));
    if (!cmd) return;
    e.preventDefault();
    if (cmd.when?.(c) ?? true) cmd.run(c);
  };
  window.addEventListener("keydown", onKey);
  return () => window.removeEventListener("keydown", onKey);
}

// keys that belong to the canvas itself: tools, nudging, leaving a selection
export function shortcut(e: KeyboardEvent, vp: Viewport, engine: Engine) {
  const mod = e.metaKey || e.ctrlKey;
  const k = e.key.toLowerCase();
  const sel = engine.selected;
  if (mod && k === "y") {
    e.preventDefault();
    engine.history.redo();
  } else if (k.startsWith("arrow") && sel.length && !mod) {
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
      sel.flatMap((id) => {
        const n = engine.store.get(id);
        return n && !n.locked ? [{ op: "update", id, props: { x: n.x + dx!, y: n.y + dy! } }] : [];
      }),
    );
  } else if (k === "enter" && sel.length === 1 && !mod) {
    e.preventDefault();
    vp.editText(sel[0]!, true);
  } else if (k === "escape") engine.select([]);
  else if (!mod && !e.altKey && !e.shiftKey) {
    const tool = (
      { v: "select", f: "frame", r: "rect", o: "ellipse", t: "text", h: "hand" } as const
    )[k as "v"];
    if (tool) vp.setTool(tool);
  }
}
