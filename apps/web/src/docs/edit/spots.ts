import type { Node } from "@tiptap/pm/model";
import type { EditorView } from "@tiptap/pm/view";
import { isList } from "./block-ops";

export type Spot = { pos: number; node: Node; dom: HTMLElement };

const domAt = (view: EditorView, pos: number) => {
  const el = view.nodeDOM(pos);
  return el instanceof HTMLElement ? el : null;
};

// the last child that starts at or above `y`; children are in order, so half are skipped each time
function childAt(view: EditorView, parent: Node, start: number, y: number): Spot | null {
  const at: number[] = [];
  parent.forEach((_, offset) => {
    at.push(start + offset);
  });
  let lo = 0;
  let hi = at.length - 1;
  while (lo < hi) {
    const mid = (lo + hi + 1) >> 1;
    const top = domAt(view, at[mid]!)?.getBoundingClientRect().top ?? 0;
    if (top <= y) lo = mid;
    else hi = mid - 1;
  }
  const dom = at.length ? domAt(view, at[lo]!) : null;
  return dom && { pos: at[lo]!, node: parent.child(lo), dom };
}

// the handle of a block stands this far to its left, over the space between two columns
const REACH = 56;

// the block a point is level with, in the column it is in
function inColumn(view: EditorView, { node, pos }: Spot, x: number, y: number) {
  let found: Spot | null = null;
  node.forEach((column, offset) => {
    const dom = domAt(view, pos + 1 + offset);
    if (!dom) return;
    const box = dom.getBoundingClientRect();
    // on a narrow page they stand under each other
    if (!found || (box.left - REACH <= x && box.top <= y))
      found = childAt(view, column, pos + 2 + offset, y);
  });
  return found as Spot | null;
}

// the block at a point on screen. with `items`, a list is seen as its separate items
export function spotAt(view: EditorView, { x, y }: { x: number; y: number }, items = true) {
  let spot = childAt(view, view.state.doc, 0, y);
  if (spot?.node.type.name === "columns") spot = inColumn(view, spot, x, y);
  while (items && spot && isList(spot.node)) {
    const item = childAt(view, spot.node, spot.pos + 1, y);
    if (!item) break;
    spot = item;
    // a list inside this item
    const inner = childAt(view, item.node, item.pos + 1, y);
    if (!inner || !isList(inner.node)) break;
    if (inner.dom.getBoundingClientRect().top > y) break;
    spot = inner;
  }
  while (items && spot?.node.type.name === "toggle" && spot.node.attrs.open !== false) {
    const inner = childAt(view, spot.node, spot.pos + 1, y);
    if (!inner || inner.pos === spot.pos + 1) break;
    spot = inner;
  }
  return spot;
}

// the middle of a block's first line, which is where its handle sits
export function firstLine(dom: HTMLElement) {
  const box = dom.getBoundingClientRect();
  if (dom.matches("hr")) return box.top + box.height / 2;
  if (dom.matches("figure, .doc-code, .doc-equation, .tableWrapper")) return box.top + 16;
  const line = dom.matches("p, h1, h2, h3") ? dom : dom.querySelector("p, h1, h2, h3");
  if (!line) return box.top + 14;
  const style = getComputedStyle(line);
  const height = Number.parseFloat(style.lineHeight) || 24;
  return line.getBoundingClientRect().top + Number.parseFloat(style.paddingTop) + height / 2;
}

export const spotOf = (view: EditorView, pos: number): Spot | null => {
  const node = view.state.doc.nodeAt(pos);
  const dom = domAt(view, pos);
  return node && dom && { pos, node, dom };
};
