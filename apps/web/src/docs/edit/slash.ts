import { type Editor, Extension } from "@tiptap/core";
import {
  type EditorState,
  Plugin,
  PluginKey,
  TextSelection,
  type Transaction,
} from "@tiptap/pm/state";
import { isItem } from "./block-ops";

// `from` is where the slash is; null while the menu is closed
export type Slash = { from: number; query: string } | null;

const KEY = new PluginKey<Slash>("slash");
export const slashOf = (s: EditorState) => KEY.getState(s) ?? null;
export const closeSlash = (tr: Transaction) => tr.setMeta(KEY, { close: true });

// the menu answers the arrows, enter and escape while it is open
export const slashKeys: { handle: ((e: KeyboardEvent) => boolean) | null } = { handle: null };

export function typeSlash(state: EditorState, from: number, to: number) {
  const tr = state.tr.insertText("/", from, to);
  return tr.setSelection(TextSelection.create(tr.doc, from + 1)).setMeta(KEY, { open: from });
}

function next(tr: Transaction, old: Slash): Slash {
  const meta = tr.getMeta(KEY) as { open?: number; close?: true } | undefined;
  if (meta?.close) return null;
  if (meta?.open !== undefined) return { from: meta.open, query: "" };
  if (!old) return null;
  const from = tr.mapping.map(old.from, -1);
  const { $from, empty } = tr.selection;
  if (!empty || $from.pos <= from || $from.start() > from) return null;
  const typed = tr.doc.textBetween(from, $from.pos, "\n", "\n");
  if (typed[0] !== "/" || typed.length > 24 || /\s\s$|^\/\s/.test(typed)) return null;
  return { from, query: typed.slice(1) };
}

// opens on a slash typed at the start of a word, never on one that was already there
export const SlashMenu = Extension.create({
  name: "slashMenu",
  priority: 1100,
  addProseMirrorPlugins: () => [
    new Plugin<Slash>({
      key: KEY,
      state: { init: () => null, apply: next },
      props: {
        handleTextInput(view, from, to, text) {
          if (text !== "/") return false;
          const $at = view.state.doc.resolve(from);
          const before = $at.parent.textBetween(0, $at.parentOffset, "\n", "\n");
          if ($at.parent.type.spec.code || !/(^|\s)$/.test(before)) return false;
          view.dispatch(typeSlash(view.state, from, to));
          return true;
        },
        handleKeyDown: (view, e) => !!slashOf(view.state) && !!slashKeys.handle?.(e),
      },
    }),
  ],
});

// opens the list of blocks in an empty line, or in a new one below a block that has something in it
export function addBelow(editor: Editor, pos: number) {
  const { state, view } = editor;
  const node = state.doc.nodeAt(pos);
  if (!node) return;
  const own = node.type.name === "paragraph" && !node.content.size;
  const line = state.schema.nodes.paragraph!.create();
  const gap = pos + node.nodeSize;
  if (!own) view.dispatch(state.tr.insert(gap, isItem(node) ? node.type.create(null, line) : line));
  const caret = own ? pos + 1 : gap + (isItem(node) ? 2 : 1);
  view.dispatch(typeSlash(editor.state, caret, caret).scrollIntoView());
  view.focus();
}
