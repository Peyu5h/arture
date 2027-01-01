import type { Editor, JSONContent } from "@tiptap/core";
import { Fragment, Node, Slice } from "@tiptap/pm/model";
import type { EditorState } from "@tiptap/pm/state";
import { yUndoPluginKey } from "@tiptap/y-tiptap";

type Range = { from: number; to: number };

// typing before and after stays in undo steps of its own
export const undoStep = (state: EditorState) =>
  yUndoPluginKey.getState(state)?.undoManager.stopCapturing();

// what comes next is taken back together with the step before it
export function joinStep(state: EditorState) {
  const steps = yUndoPluginKey.getState(state)?.undoManager;
  if (steps) steps.lastChange = Date.now();
}

// the one place where a stretch of the document is swapped for new content: a single undo
// brings the old text back. returns where the new content is, to select, accept or revert it
export function replaceRange(editor: Editor, range: Range, blocks: JSONContent[]): Range {
  const { state, view } = editor;
  const nodes = blocks.map((b) => Node.fromJSON(state.schema, b));
  const only = nodes.length === 1 && nodes[0]!.isTextblock ? nodes[0]! : null;
  const inside = state.doc.resolve(range.from).sameParent(state.doc.resolve(range.to));
  // words for words: the paragraph around them stays what it is
  const slice =
    only?.type.name === "paragraph" && inside
      ? new Slice(only.content, 0, 0)
      : new Slice(Fragment.from(nodes), 0, 0);
  const $from = state.doc.resolve(range.from);
  const $to = state.doc.resolve(range.to);
  // whole blocks take the place of whole blocks, so no empty line is left behind
  const whole =
    slice.content.firstChild?.isBlock &&
    $from.parent.isTextblock &&
    $from.parentOffset === 0 &&
    $to.parent.isTextblock &&
    $to.parentOffset === $to.parent.content.size &&
    $from.sharedDepth($to.pos) >= $from.depth - 1;
  const at = whole ? { from: $from.before(), to: $to.after() } : range;
  undoStep(state);
  const tr = state.tr.replaceRange(at.from, at.to, slice);
  view.dispatch(tr.scrollIntoView());
  undoStep(editor.state);
  return { from: tr.mapping.map(at.from, -1), to: tr.mapping.map(at.to, 1) };
}

// the whole text, for an import or a starting point
export const replaceAll = (editor: Editor, blocks: JSONContent[]) =>
  replaceRange(editor, { from: 0, to: editor.state.doc.content.size }, blocks);
