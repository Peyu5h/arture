import type { Editor, JSONContent } from "@tiptap/core";
import type { ResolvedPos } from "@tiptap/pm/model";
import { NodeSelection, TextSelection } from "@tiptap/pm/state";
import type { BlockId } from "./block-list";
import { isItem, isList } from "./block-ops";
import { undoStep } from "./replace";

// what the block at the caret is
export function blockAt(e: Editor): BlockId {
  for (const l of [1, 2, 3] as const) if (e.isActive("heading", { level: l })) return `h${l}`;
  if (e.isActive("codeBlock")) return "code";
  if (e.isActive("taskList")) return "todo";
  if (e.isActive("orderedList")) return "numbered";
  if (e.isActive("bulletList")) return "bullet";
  if (e.isActive("callout")) return "callout";
  if (e.isActive("toggle")) return "toggle";
  if (e.isActive("blockquote")) return "quote";
  return "text";
}

export function turnInto(editor: Editor, id: BlockId) {
  if (editor.state.selection.empty && blockAt(editor) === id) return true;
  // out of whatever it was first, so any block can become any other
  let c = editor.chain().focus();
  // an item climbs out of its lists step by step, so the ones around it stay nested as they were
  for (let i = 0; i < 4; i++)
    c = c.command(({ tr, commands }) => {
      const { $from } = tr.selection;
      let d = $from.depth;
      while (d && !isItem($from.node(d))) d--;
      return !d || commands.liftListItem($from.node(d).type.name);
    });
  for (let i = 0; i < 4; i++) c = c.clearNodes();
  const kinds: Partial<Record<BlockId, () => typeof c>> = {
    h1: () => c.setNode("heading", { level: 1 }),
    h2: () => c.setNode("heading", { level: 2 }),
    h3: () => c.setNode("heading", { level: 3 }),
    bullet: () => c.toggleBulletList(),
    numbered: () => c.toggleOrderedList(),
    todo: () => c.toggleTaskList(),
    quote: () => c.setBlockquote(),
    callout: () => c.setCallout(),
    toggle: () => c.setToggle(),
    code: () => c.setCodeBlock(),
  };
  undoStep(editor.state);
  const done = (kinds[id]?.() ?? c).run();
  undoStep(editor.state);
  return done;
}

const blankLine = ($p: ResolvedPos) =>
  $p.parent.type.name === "paragraph" && !$p.parent.content.size;

// an empty line to go on with, under the block with the caret unless that is one
export function newLine(editor: Editor) {
  editor.commands.command(({ tr, state }) => {
    const { $from, $to } = state.selection;
    if (blankLine($from) && $from.depth === 1) return true;
    const at = $to.depth ? $to.after(1) : state.selection.to;
    tr.insert(at, state.schema.nodes.paragraph!.create());
    tr.setSelection(TextSelection.create(tr.doc, at + 1)).scrollIntoView();
    return true;
  });
}

// where the caret goes into a new block, and which are chosen instead
const OPENED = new Set(["table", "columns"]);
const CHOSEN = new Set(["design", "equation"]);

// takes the place of an empty line, or goes in after the block with the caret. a list holds only
// its items, so there the new block goes in below the list
export function insertBlock(editor: Editor, block: JSONContent) {
  if (blankLine(editor.state.selection.$from) && blockAt(editor) !== "text")
    turnInto(editor, "text");
  editor.commands.command(({ tr, state }) => {
    const { $from } = state.selection;
    const node = state.schema.nodeFromJSON(block);
    const empty = blankLine($from);
    let depth = $from.depth;
    for (let d = 1; d <= $from.depth; d++) if (isList($from.node(d))) depth = Math.min(depth, d);
    const after = depth ? $from.after(depth) : state.selection.to;
    if (empty) tr.replaceWith($from.before(), $from.after(), node);
    else tr.insert(after, node);
    const at = empty ? $from.before() : after;
    const end = at + node.nodeSize;
    // there is always a line to go on writing
    const $end = tr.doc.resolve(end);
    if (!$end.nodeAfter) tr.insert(end, state.schema.nodes.paragraph!.create());
    if (OPENED.has(node.type.name)) tr.setSelection(TextSelection.near(tr.doc.resolve(at + 1)));
    else if (node.isAtom && !CHOSEN.has(node.type.name))
      tr.setSelection(TextSelection.near(tr.doc.resolve(end)));
    else tr.setSelection(NodeSelection.create(tr.doc, at));
    tr.scrollIntoView();
    return true;
  });
  // an equation has a field of its own to write in
  if (block.type !== "equation") editor.view.focus();
}
