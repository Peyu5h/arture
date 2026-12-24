import { isBent, lengths } from "@arture/engine";
import { cursorFor } from "./cursor";
import { drawOps } from "./draw";
import { type Box, nodeBox, normalize, resizeBox } from "./geometry";
import { typing } from "./on";
import { shortcut } from "./shortcuts";
import { snapMove } from "./snap";
import { slotAt } from "./stack";
import { wheelPan } from "./view";
import type { Viewport } from "./viewport";
import type { Tool } from "./viewport-types";

// pointer, wheel and key handling for the canvas; the viewport owns the state it moves
export function down(vp: Viewport, e: PointerEvent) {
  vp.editText(null);
  vp.canvas.focus();
  // right click selects what is under it and leaves the rest to the context menu
  if (e.button === 2) {
    const hit = vp.hitAt(e);
    if (!hit) vp.engine.select([]);
    else if (!vp.state.selection.includes(hit)) vp.engine.select([hit]);
    return;
  }
  vp.canvas.setPointerCapture(e.pointerId);
  let p = vp.toWorld(e);
  const tool = vp.state.tool;
  if (tool === "hand" || vp.space || e.button === 1) {
    vp.drag = { kind: "pan", sx: p.sx, sy: p.sy, vx: vp.view.x, vy: vp.view.y };
    vp.canvas.style.cursor = "grabbing";
    return;
  }
  // stacked pages: a press on another page makes it the one you edit
  if (vp.stacked) {
    const at = slotAt(vp.stack(), p.x, p.y);
    if (at && at.id !== vp.pageId) {
      vp.activate(at.id);
      p = vp.toWorld(e);
    }
  }
  if (tool !== "select") {
    vp.drag = { kind: "create", tool, sx: p.x, sy: p.y, box: { x: p.x, y: p.y, w: 0, h: 0 } };
    return;
  }
  const sel = vp.state.selection;
  const handle = vp.handleAt(p);
  if (handle) {
    const n = vp.engine.store.get(sel[0]!)!;
    vp.drag = { kind: "resize", id: n.id, handle, sx: p.x, sy: p.y, start: nodeBox(n) };
    return;
  }
  const hit = vp.hitAt(e);
  if (!hit) {
    vp.engine.select([]);
    return;
  }
  if (e.shiftKey) {
    vp.engine.select(sel.includes(hit) ? sel.filter((s) => s !== hit) : [...sel, hit]);
  } else if (!sel.includes(hit)) vp.engine.select([hit]);
  const start = new Map<string, Box>();
  for (const id of vp.engine.selected) {
    const n = vp.engine.store.get(id);
    if (n && !n.locked) start.set(id, nodeBox(n));
  }
  vp.drag = { kind: "move", sx: p.x, sy: p.y, start, moved: false };
}

export function move(vp: Viewport, e: PointerEvent) {
  const p = vp.toWorld(e);
  const d = vp.drag;
  if (!d) {
    if (vp.state.tool !== "select" || vp.space) return;
    const hit = vp.hitAt(e);
    vp.setHover(hit);
    const node = hit ? vp.engine.store.get(hit) : null;
    const selected = !!hit && vp.state.selection.includes(hit);
    vp.canvas.style.cursor = cursorFor("select", { handle: vp.handleAt(p), node, selected });
    return;
  }
  if (d.kind === "pan") {
    vp.fitted = false;
    vp.view.x = d.vx - (p.sx - d.sx) / vp.view.zoom;
    vp.view.y = d.vy - (p.sy - d.sy) / vp.view.zoom;
    vp.clamp();
    vp.invalidate();
    return;
  }
  if (d.kind === "create") {
    d.box = normalize(d.sx, d.sy, p.x, p.y, e.shiftKey);
    vp.invalidate();
    return;
  }
  const dx = Math.round(p.x - d.sx);
  const dy = Math.round(p.y - d.sy);
  if (d.kind === "move") {
    if (!d.moved && Math.hypot(dx, dy) < 2) return;
    d.moved = true;
    const s = snapMove(vp.engine.store, vp.pageId, d.start, dx, dy, vp.view.zoom, e.altKey);
    vp.guides = s.guides;
    const { fx, fy } = s;
    for (const [id, b] of d.start) vp.preview.set(id, { x: b.x + fx, y: b.y + fy });
  } else {
    const n = vp.engine.store.get(d.id);
    // there is no line to wrap in a bent text, so its box makes the letters bigger or smaller
    const bent = n?.type === "text" && isBent(n);
    const box = resizeBox(d.start, d.handle, dx, dy, e.shiftKey || bent);
    vp.preview.set(d.id, bent ? { ...lengths(n, box.w / d.start.w), ...box } : box);
  }
  vp.invalidate();
}

export function up(vp: Viewport, e: PointerEvent) {
  const d = vp.drag;
  vp.drag = null;
  if (vp.canvas.hasPointerCapture(e.pointerId)) vp.canvas.releasePointerCapture(e.pointerId);
  if (!d) return;
  if (d.kind === "pan") {
    vp.setTool(vp.state.tool);
    vp.follow();
    return;
  }
  if (d.kind === "create") return create(vp, d.tool, d.box);
  vp.guides = {};
  const ops = [...vp.preview].map(([id, props]) => ({ op: "update", id, props }));
  vp.preview.clear();
  if (ops.length) vp.apply(d.kind === "move" ? "Move" : "Resize", ops);
  vp.invalidate();
}

function create(vp: Viewport, tool: Tool, box: Box) {
  const r = vp.apply(`Add ${tool}`, drawOps(tool, box, vp.pageId));
  const id = r.ids.tmp_new;
  if (id) vp.engine.select([id]);
  if (id && tool === "text") vp.editText(id, true);
  vp.setTool("select");
}

export function wheel(vp: Viewport, e: WheelEvent) {
  e.preventDefault();
  const p = vp.toWorld(e);
  vp.fitted = false;
  const zoom = wheelPan(vp.view, e);
  if (zoom) vp.zoomTo(zoom, p.sx, p.sy);
  else vp.clamp();
  vp.follow();
  vp.invalidate();
}

export function key(vp: Viewport, e: KeyboardEvent, down: boolean) {
  if (typing(e.target)) return;
  if (e.code === "Space") {
    vp.space = down;
    vp.canvas.style.cursor = cursorFor(vp.state.tool, { space: down });
    if (down) e.preventDefault();
    return;
  }
  if (down) shortcut(e, vp, vp.engine);
}
