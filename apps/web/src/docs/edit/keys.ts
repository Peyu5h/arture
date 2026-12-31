import { type Editor, Extension } from "@tiptap/core";
import { NodeSelection } from "@tiptap/pm/state";
import type { BlockId } from "./block-list";
import { currentBlock, duplicateBlock, shiftBlock } from "./block-ops";
import { turnInto } from "./blocks";

const NUMBERED: BlockId[] = [
  "text",
  "h1",
  "h2",
  "h3",
  "todo",
  "bullet",
  "numbered",
  "callout",
  "code",
];

const duplicate = (editor: Editor) => {
  const pos = currentBlock(editor.state);
  if (pos !== null) duplicateBlock(editor, pos);
  return true;
};

// first the block, then the page, as in other block editors
function selectAll(editor: Editor) {
  const { selection } = editor.state;
  const { $from, $to } = selection;
  const inside = $from.sameParent($to) && $from.parent.isTextblock && $from.parent.content.size;
  if (!inside || (selection.from === $from.start() && selection.to === $from.end())) return false;
  return editor.commands.setTextSelection({ from: $from.start(), to: $from.end() });
}

function selectBlock(editor: Editor) {
  const { selection, doc } = editor.state;
  if (selection instanceof NodeSelection) return false;
  const pos = currentBlock(editor.state);
  const node = pos === null ? null : doc.nodeAt(pos);
  if (!node || !NodeSelection.isSelectable(node)) return false;
  return editor.commands.setNodeSelection(pos!);
}

const toggleTask = (editor: Editor) => {
  if (!editor.isActive("taskItem")) return false;
  const { checked } = editor.getAttributes("taskItem");
  return editor.commands.updateAttributes("taskItem", { checked: !checked });
};

// what the keys open around the text
export type Outside = Record<
  "link" | "find" | "blockMenu" | "title" | "write" | "comment",
  () => void
>;

// up from the first line, or back from an empty one, goes to the title
function toTitle(editor: Editor, back: boolean, go: () => void) {
  const { $from, empty } = editor.state.selection;
  if (!empty || $from.pos !== 1 || (back && $from.parent.content.size)) return false;
  if (back && $from.parent.type.name !== "paragraph") return false;
  go();
  return true;
}

export const Keys = Extension.create<Outside>({
  name: "docKeys",
  priority: 1050,
  addOptions: () => ({
    link: () => {},
    find: () => {},
    blockMenu: () => {},
    title: () => {},
    write: () => {},
    comment: () => {},
  }),
  addKeyboardShortcuts() {
    const { editor, options } = this;
    const open = (fn: () => void) => () => {
      fn();
      return true;
    };
    return {
      ...Object.fromEntries(
        NUMBERED.flatMap((id, i) =>
          ["Mod-Alt", "Mod-Shift"].map((m) => [`${m}-${i}`, () => turnInto(editor, id)]),
        ),
      ),
      "Mod-d": () => duplicate(editor),
      "Mod-Shift-ArrowUp": () => shiftBlock(editor, -1),
      "Mod-Shift-ArrowDown": () => shiftBlock(editor, 1),
      "Mod-Enter": () => toggleTask(editor),
      "Mod-Shift-x": () => editor.commands.toggleStrike(),
      "Mod-a": () => selectAll(editor),
      "Mod-k": open(options.link),
      "Mod-j": open(options.write),
      "Mod-Alt-m": open(options.comment),
      "Mod-f": open(options.find),
      "Mod-/": open(options.blockMenu),
      ArrowUp: () => toTitle(editor, false, options.title),
      Backspace: () => toTitle(editor, true, options.title),
      Escape: () => selectBlock(editor),
    };
  },
});
