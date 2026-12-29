import { type Editor, Extension } from "@tiptap/core";
import {
  type EditorState,
  Plugin,
  PluginKey,
  TextSelection,
  type Transaction,
} from "@tiptap/pm/state";
import { isItem } from "./block-ops";

// a slash lists the blocks, the other two list the pages that can be named here
export type Sign = "/" | "@" | "[[";
// `from` is where the sign is; null while the menu is closed
export type Slash = { from: number; query: string; sign: Sign } | null;

const KEY = new PluginKey<Slash>("slash");
export const slashOf = (s: EditorState) => KEY.getState(s) ?? null;
export const closeSlash = (tr: Transaction) => tr.setMeta(KEY, { close: true });

// the menu answers the arrows, enter and escape while it is open
export const slashKeys: { handle: ((e: KeyboardEvent) => boolean) | null } = { handle: null };

export function typeSlash(state: EditorState, from: number, to: number, sign: Sign = "/") {
  const tr = state.tr.insertText(sign, from, to);
  const open = { from, sign };
  return tr.setSelection(TextSelection.create(tr.doc, from + sign.length)).setMeta(KEY, { open });
}

function next(tr: Transaction, old: Slash): Slash {
  const meta = tr.getMeta(KEY) as { open?: { from: number; sign: Sign }; close?: true } | undefined;
  if (meta?.close) return null;
  if (meta?.open) return { ...meta.open, query: "" };
  if (!old) return null;
  const { sign } = old;
  const from = tr.mapping.map(old.from, -1);
  const { $from, empty } = tr.selection;
  if (!empty || $from.pos <= from || $from.start() > from) return null;
  const typed = tr.doc.textBetween(from, $from.pos, "\n", "\n");
  const query = typed.slice(sign.length);
  if (!typed.startsWith(sign) || typed.length > (sign === "/" ? 24 : 60)) return null;
  return /\s\s$|^\s/.test(query) ? null : { from, query, sign };
}

// opens on a sign typed at the start of a word, never on one that was already there
export const SlashMenu = Extension.create({
  name: "slashMenu",
  priority: 1100,
  addProseMirrorPlugins: () => [
    new Plugin<Slash>({
      key: KEY,
      state: { init: () => null, apply: next },
      props: {
        handleTextInput(view, from, to, text) {
          if (text !== "/" && text !== "@" && text !== "[") return false;
          const $at = view.state.doc.resolve(from);
          const before = $at.parent.textBetween(0, $at.parentOffset, "\n", "\n");
          const start = text === "[" ? /(^|\s)\[$/ : /(^|\s)$/;
          if ($at.parent.type.spec.code || !start.test(before)) return false;
          const sign = text === "[" ? "[[" : text;
          view.dispatch(typeSlash(view.state, from - sign.length + 1, to, sign));
          return true;
        },
        handleKeyDown: (view, e) => !!slashOf(view.state) && !!slashKeys.handle?.(e),
      },
    }),
  ],
});

// the list of pages at the caret, as if its sign had been typed
export const openPages = ({ state, view }: Editor) =>
  view.dispatch(typeSlash(state, state.selection.from, state.selection.to, "@"));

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
