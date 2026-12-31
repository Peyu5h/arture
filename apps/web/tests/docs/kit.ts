import type { Editor } from "@tiptap/core";
import { getSchema } from "@tiptap/core";
import { Node } from "@tiptap/pm/model";
import { EditorState, type Plugin, TextSelection, type Transaction } from "@tiptap/pm/state";
import { fromMarkdown, toMarkdown } from "@/docs/convert/markdown";
import { content } from "@/docs/schema";

export const schema = getSchema(content);

// the commands need a state and somewhere to send changes, not a page
export function page(md: string, plugins: Plugin[] = []) {
  const doc = Node.fromJSON(schema, { type: "doc", content: fromMarkdown(md) });
  const heard = new Set<(e: { transaction: Transaction }) => void>();
  const editor = {
    on: (_: string, l: (e: { transaction: Transaction }) => void) => void heard.add(l),
    state: EditorState.create({ doc, plugins }),
    schema,
    steps: 0,
    view: {
      focus() {},
      dispatch(tr: Transaction) {
        editor.state = editor.state.apply(tr);
        if (tr.docChanged) editor.steps++;
        editor.state.doc.check();
        for (const l of heard) l({ transaction: tr });
      },
    },
  };
  const at = (text: string) => {
    let found = -1;
    editor.state.doc.descendants((n, pos) => {
      if (found < 0 && n.isText && n.text!.includes(text)) found = pos + n.text!.indexOf(text);
    });
    return found;
  };
  // the block or list item the words are in
  const block = (text: string) => {
    const $p = editor.state.doc.resolve(at(text));
    for (let d = $p.depth; d > 1; d--) if (/Item$/.test($p.node(d).type.name)) return $p.before(d);
    return $p.before(1);
  };
  return {
    editor: editor as unknown as Editor,
    at,
    block,
    steps: () => editor.steps,
    end: (text: string) => {
      const pos = block(text);
      return pos + editor.state.doc.nodeAt(pos)!.nodeSize;
    },
    // the caret before the words, or a selection from them to the end of others
    caret(text: string, to?: string) {
      const { state } = editor;
      const end = to === undefined ? at(text) : at(to) + to.length;
      const picked = TextSelection.create(state.doc, at(text), end);
      editor.state = state.apply(state.tr.setSelection(picked));
    },
    md: () => toMarkdown(editor.state.doc.toJSON()).trim(),
  };
}
