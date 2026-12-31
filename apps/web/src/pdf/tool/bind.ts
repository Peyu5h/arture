import { lineAt, wordAt } from "@arture/pdf";
import { toast } from "@arture/ui";
import { on } from "@/editor/on";
import { slotAt } from "@/editor/stack";
import { addNote } from "../note/note";
import type { PdfSession } from "../session";
import { changeAt, drag, finish, isWordTool, type Live, type Press, start } from "./gesture";
import { paintOver } from "./paint";

// the pointer over the pages, before the canvas gets it: this editor's own tools, and choosing
// words where there is no layer
export function bindPointer(host: HTMLElement, s: PdfSession) {
  const { vp } = s;
  if (!vp) return () => {};
  const { canvas } = vp;
  const ctx = canvas.getContext("2d")!;
  let live: Live | null = null;
  let press: number | null = null;
  let over: { x: number; y: number } | null = null;

  const at = (e: PointerEvent): Press => {
    const { x, y } = vp.toWorld(e);
    return { p: { x, y }, shift: e.shiftKey, scale: vp.view.zoom };
  };
  const mine = (e: Event) => {
    e.stopPropagation();
    e.preventDefault();
  };

  const down = (e: PointerEvent) => {
    if (e.target !== canvas || e.button !== 0 || vp.space || vp.state.tool === "hand") return;
    s.pick([]);
    const own = s.own;
    if (own) {
      mine(e);
      vp.editText(null);
      vp.canvas.focus();
    }
    const spot = vp.toWorld(e);
    const slot = slotAt(vp.stack(), spot.x, spot.y);
    if (own && !slot) return;
    if (own && slot && slot.id !== vp.pageId) vp.activate(slot.id);
    const p = at(e);
    if (own === "note") return addNote(s, p.p.x, p.p.y);
    if (own === "words") {
      changeAt(s, p.p).catch(() => toast("This page cannot be read"));
      return;
    }
    if (own) live = start(s, own, p);
    else if (choosing(e)) live = { kind: "words", tool: null, from: p.p };
    if (!live) return;
    press = e.pointerId;
    host.setPointerCapture(press);
    vp.invalidate();
  };
  // with the arrow on words of the page and on nothing that lies over them
  const choosing = (e: PointerEvent) =>
    vp.state.tool === "select" &&
    !vp.hitAt(e) &&
    !vp.handleAt(vp.toWorld(e)) &&
    !!lineAt(s.near?.lines ?? [], vp.toWorld(e));

  const move = (e: PointerEvent) => {
    if (live && e.pointerId === press) {
      mine(e);
      drag(s, live, at(e));
      vp.invalidate();
      return;
    }
    over = e.target === canvas ? at(e).p : null;
    if (s.own) {
      if (e.target === canvas) e.stopPropagation();
      const text = s.own === "words" || isWordTool(s.own);
      canvas.style.cursor = text
        ? over && lineAt(s.near?.lines ?? [], over, 2)
          ? "text"
          : s.own === "highlight"
            ? "crosshair"
            : "default"
        : "crosshair";
      if (s.own === "words") vp.invalidate();
    }
  };
  const settle = (e: PointerEvent) => {
    if (!s.own && !live && !vp.drag && !vp.space && e.target === canvas && choosing(e))
      canvas.style.cursor = "text";
  };
  const up = (e: PointerEvent) => {
    if (!live || e.pointerId !== press) return;
    mine(e);
    const done = live;
    live = null;
    press = null;
    if (e.type === "pointerup") finish(s, done);
    vp.invalidate();
  };
  const twice = (e: MouseEvent) => {
    if (e.target !== canvas || s.own || vp.hitAt(e)) return;
    const { x, y } = vp.toWorld(e);
    s.pick(wordAt(s.near?.lines ?? [], { x, y }));
  };

  const early = { capture: true };
  const offs = [
    on(host, "pointerdown", down, early),
    on(host, "pointermove", move, early),
    on(host, "pointermove", settle),
    on(host, "pointerup", up, early),
    on(host, "pointercancel", up, early),
    on(host, "dblclick", twice),
    vp.onPaint(() => paintOver(ctx, s, live, over)),
  ];
  return () => {
    for (const off of offs) off();
  };
}
