import type { Node } from "@arture/schema";

export type Box = { x: number; y: number; w: number; h: number };
export type Handle = "nw" | "ne" | "sw" | "se";

export function nodeBox(n: Node): Box {
  return { x: n.x, y: n.y, w: n.w, h: n.h };
}

export function normalize(ax: number, ay: number, bx: number, by: number, square: boolean): Box {
  let w = bx - ax;
  let h = by - ay;
  if (square) {
    const s = Math.max(Math.abs(w), Math.abs(h));
    w = Math.sign(w || 1) * s;
    h = Math.sign(h || 1) * s;
  }
  return { x: Math.min(ax, ax + w), y: Math.min(ay, ay + h), w: Math.abs(w), h: Math.abs(h) };
}

export function resizeBox(s: Box, handle: Handle, dx: number, dy: number, keepRatio: boolean): Box {
  const left = handle === "nw" || handle === "sw";
  const top = handle === "nw" || handle === "ne";
  let w = Math.max(1, s.w + (left ? -dx : dx));
  let h = Math.max(1, s.h + (top ? -dy : dy));
  if (keepRatio) {
    const r = Math.max(w / s.w, h / s.h);
    w = Math.round(s.w * r);
    h = Math.round(s.h * r);
  }
  return { x: left ? s.x + s.w - w : s.x, y: top ? s.y + s.h - h : s.y, w, h };
}

export function corners(s: Box | null): [Handle, number, number][] {
  if (!s) return [];
  return [
    ["nw", s.x, s.y],
    ["ne", s.x + s.w, s.y],
    ["sw", s.x, s.y + s.h],
    ["se", s.x + s.w, s.y + s.h],
  ];
}

const HEADER = 34; // page label and actions above a stacked page
const TOOLBAR = 48; // the tools float over the top of a narrow canvas

// where the selection bar goes: above the layer, or below it when that would cover the
// page header or leave the canvas
export function barTop(
  sel: Pick<Box, "y" | "h">,
  bar: number,
  host: { w: number; h: number },
  page?: Pick<Box, "y" | "h">,
) {
  const top = (host.w < 768 ? TOOLBAR : 0) + 8;
  const above = sel.y - bar - 12;
  const onHeader = page && above < page.y && above + bar > page.y - HEADER;
  if (above > top && !onHeader) return above;
  const below = Math.min(sel.y + sel.h + 12, host.h - bar - 64);
  // past the page's end is the add page button, so go over the header instead when it fits
  const over = page ? page.y - HEADER - bar : 0;
  return page && below + bar > page.y + page.h && over > top ? over : below;
}
