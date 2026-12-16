import type { DocStore } from "@arture/engine";
import type { Box } from "./geometry";
import type { View } from "./view";

export type Slot = Box & { id: string; n: number };
export type Stack = { slots: Slot[]; add: Box };

// slides keep the page strip; every other design stacks its pages down the canvas
export function isDeck(p: { w: number; h: number }) {
  const r = p.w / p.h;
  return Math.abs(r - 16 / 9) < 0.02 || Math.abs(r - 4 / 3) < 0.02;
}

// pages top to bottom on one centre line, in the coordinates of the active page,
// with the add page tile under the last one
export function stackOf(store: DocStore, active: string): Stack {
  const pages = store.pages();
  const gap = Math.round(Math.max(40, Math.max(...pages.map((p) => p.h)) * 0.06));
  let y = 0;
  const raw = pages.map((p, i) => {
    const s = { id: p.id, n: i + 1, x: -p.w / 2, y, w: p.w, h: p.h };
    y += p.h + gap;
    return s;
  });
  const a = raw.find((s) => s.id === active) ?? raw[0];
  const slots = raw.map((s) => ({ ...s, x: s.x - (a?.x ?? 0), y: s.y - (a?.y ?? 0) }));
  const last = slots[slots.length - 1];
  const add = last
    ? {
        x: last.x,
        y: last.y + last.h + gap,
        w: last.w,
        h: Math.round(Math.max(gap * 2, Math.min(last.w, last.h) * 0.2)),
      }
    : { x: 0, y: 0, w: 0, h: 0 };
  return { slots, add };
}

export function stackBounds({ slots, add }: Stack): Box {
  const xs = slots.map((s) => s.x);
  const x = Math.min(...xs, add.x);
  const r = Math.max(...slots.map((s) => s.x + s.w), add.x + add.w);
  const top = slots[0]?.y ?? 0;
  return { x, y: top, w: r - x, h: add.y + add.h - top };
}

const inside = (b: Box, x: number, y: number) =>
  x >= b.x && y >= b.y && x <= b.x + b.w && y <= b.y + b.h;

export function slotAt(st: Stack, x: number, y: number): Slot | "add" | null {
  if (inside(st.add, x, y)) return "add";
  return st.slots.find((s) => inside(s, x, y)) ?? null;
}

export function onScreen(b: Box, v: View, cw: number, ch: number): Box | null {
  const s = { x: (b.x - v.x) * v.zoom, y: (b.y - v.y) * v.zoom, w: b.w * v.zoom, h: b.h * v.zoom };
  return s.x + s.w < 0 || s.y + s.h < 0 || s.x > cw || s.y > ch ? null : s;
}

// the page that fills most of the screen, which becomes the one you edit
export function mostVisible(st: Stack, v: View, cw: number, ch: number) {
  let best: string | null = null;
  let area = 0;
  for (const s of st.slots) {
    const r = onScreen(s, v, cw, ch);
    if (!r) continue;
    const a =
      Math.max(0, Math.min(r.x + r.w, cw) - Math.max(r.x, 0)) *
      Math.max(0, Math.min(r.y + r.h, ch) - Math.max(r.y, 0));
    if (a > area) [best, area] = [s.id, a];
  }
  return best;
}

// page labels above each page and the dashed add page tile, in screen pixels
export function drawStack(
  ctx: CanvasRenderingContext2D,
  st: Stack,
  v: View,
  cw: number,
  ch: number,
  css: CSSStyleDeclaration,
) {
  const muted = css.getPropertyValue("--fg-muted") || "#888";
  const line = css.getPropertyValue("--border-strong") || "#555";
  ctx.font = `500 12px ${css.getPropertyValue("--font-sans") || "sans-serif"}`;
  ctx.textBaseline = "bottom";
  ctx.fillStyle = muted;
  for (const s of st.slots) {
    const r = onScreen(s, v, cw, ch + 24);
    if (r) ctx.fillText(`Page ${s.n}`, r.x, r.y - 8);
  }
  const a = onScreen(st.add, v, cw, ch);
  if (!a) return;
  ctx.save();
  ctx.setLineDash([6, 5]);
  ctx.strokeStyle = line;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.roundRect(a.x + 0.5, a.y + 0.5, a.w - 1, a.h - 1, 6);
  ctx.stroke();
  ctx.restore();
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("+  Add page", a.x + a.w / 2, a.y + a.h / 2);
  ctx.textAlign = "start";
}
