import type { Editor } from "@tiptap/core";
import { Fragment, type Node, type ResolvedPos } from "@tiptap/pm/model";
import { type EditorState, NodeSelection, TextSelection, type Transaction } from "@tiptap/pm/state";
import { undoStep } from "./replace";

const LISTS = new Set(["bulletList", "orderedList", "taskList"]);
export const isList = (n: Node) => LISTS.has(n.type.name);
export const isItem = (n: Node) => n.type.name === "listItem" || n.type.name === "taskItem";

// under the line of a toggle and in a column each block is one of its own; the line itself is the
// toggle
const inside = ($pos: ResolvedPos, d: number) => {
  const around = d > 1 ? $pos.node(d - 1).type.name : "";
  return around === "column" || (around === "toggle" && $pos.index(d - 1) > 0);
};

// the block a position belongs to: its list item, or else the piece of the page it is in
export function blockPos($pos: ResolvedPos) {
  for (let d = $pos.depth; d > 0; d--) {
    if (isItem($pos.node(d)) || inside($pos, d)) return $pos.before(d);
    if (d === 1) return $pos.before(1);
  }
  return $pos.nodeAfter ? $pos.pos : null;
}

export function currentBlock(state: EditorState) {
  const { selection } = state;
  if (selection instanceof NodeSelection && selection.node.isBlock) return selection.from;
  return blockPos(selection.$from);
}

// taking the only item out of a list takes the list with it, and a column is never without a line
function whole(doc: Node, pos: number) {
  let $at = doc.resolve(pos);
  let node = doc.nodeAt(pos)!;
  while ($at.depth && isList($at.parent) && $at.parent.childCount === 1) {
    node = $at.parent;
    $at = doc.resolve($at.before());
  }
  return { from: $at.pos, to: $at.pos + node.nodeSize };
}

function edit(editor: Editor, run: (tr: Transaction) => void) {
  const { tr } = editor.state;
  undoStep(editor.state);
  run(tr);
  editor.view.dispatch(tr.scrollIntoView());
  undoStep(editor.state);
}

const into = (tr: Transaction, pos: number) => {
  const node = tr.doc.nodeAt(pos);
  if (!node) return;
  tr.setSelection(
    node.isAtom || node.type.name === "table" || node.type.name === "picture"
      ? NodeSelection.create(tr.doc, pos)
      : TextSelection.near(tr.doc.resolve(pos + 1)),
  );
};

export function removeBlock(editor: Editor, pos: number) {
  edit(editor, (tr) => {
    const { from, to } = whole(tr.doc, pos);
    tr.delete(from, to);
    tr.setSelection(TextSelection.near(tr.doc.resolve(Math.min(from, tr.doc.content.size)), -1));
  });
  editor.view.focus();
}

export function duplicateBlock(editor: Editor, pos: number) {
  const node = editor.state.doc.nodeAt(pos);
  if (!node) return;
  edit(editor, (tr) => into(tr.insert(pos + node.nodeSize, node), pos + node.nodeSize));
  editor.view.focus();
}

// puts the block at `to`, a gap between two blocks. an item dropped among the pieces of the page
// brings a list of its own kind, and one dropped in another list becomes that kind of item
export function moveBlock(editor: Editor, pos: number, to: number) {
  const { doc } = editor.state;
  const node = doc.nodeAt(pos);
  if (!node || (to >= pos && to <= pos + node.nodeSize)) return;
  const $to = doc.resolve(to);
  const $from = doc.resolve(pos);
  let moved = node;
  if (isItem(node) && isList($to.parent)) {
    const type = $to.parent.type.contentMatch.defaultType;
    if (type && type !== node.type) moved = type.create(null, node.content);
  } else if (isItem(node)) moved = $from.parent.type.create(null, Fragment.from(node));
  edit(editor, (tr) => {
    const cut = whole(doc, pos);
    tr.delete(cut.from, cut.to);
    const at = tr.mapping.map(to);
    tr.insert(at, moved);
    into(tr, at);
  });
  editor.view.focus();
}

// one place up or down among its siblings
export function shiftBlock(editor: Editor, by: -1 | 1) {
  const pos = currentBlock(editor.state);
  if (pos === null) return false;
  const $pos = editor.state.doc.resolve(pos);
  const i = $pos.index();
  const other = $pos.parent.maybeChild(i + by);
  const node = $pos.nodeAfter;
  // nothing takes the place of a toggle's line
  if (!other || !node || ($pos.parent.type.name === "toggle" && i + by === 0)) return true;
  moveBlock(editor, pos, by < 0 ? pos - other.nodeSize : pos + node.nodeSize + other.nodeSize);
  return true;
}
