import { type Editor, type JSONContent, mergeAttributes, Node } from "@tiptap/core";
import { Fragment, type ResolvedPos } from "@tiptap/pm/model";
import { TextSelection } from "@tiptap/pm/state";

const MOST = 4;

// two to four stacks of blocks side by side. on a narrow page they stand under each other
export const Columns = Node.create({
  name: "columns",
  group: "block",
  content: `column{2,${MOST}}`,
  isolating: true,
  parseHTML: () => [{ tag: "div[data-columns]" }],
  renderHTML: ({ HTMLAttributes }) => [
    "div",
    mergeAttributes({ "data-columns": "" }, HTMLAttributes),
    0,
  ],
  // the signs are comments, so another app shows the text in one stack and nothing else
  markdownTokenizer: {
    name: "columns",
    level: "block",
    start: "<!-- columns",
    tokenize(src, _, lexer) {
      const [raw, inner] =
        /^<!-- columns -->\s*\n([\s\S]*?)<!-- end columns -->[ \t]*(?:\n|$)/.exec(src) ?? [];
      const parts = inner?.split(/^<!-- column -->[ \t]*$/m) ?? [];
      if (!raw || parts.length < 2 || parts.length > MOST) return;
      return {
        type: "columns",
        raw,
        columns: parts.map((p) => lexer.blockTokens(p.trim())),
      };
    },
  },
  parseMarkdown: (token, h) =>
    h.createNode(
      "columns",
      undefined,
      (token.columns ?? []).map((tokens: NonNullable<typeof token.tokens>) => {
        const blocks = (h.parseBlockChildren ?? h.parseChildren)(tokens);
        return h.createNode("column", undefined, blocks.length ? blocks : [{ type: "paragraph" }]);
      }),
    ),
  renderMarkdown: (node: JSONContent, h) => {
    const parts = (node.content ?? []).map((column) =>
      (column.content ?? []).map((c) => h.renderChildren([c])).join("\n\n"),
    );
    return `<!-- columns -->\n\n${parts.join("\n\n<!-- column -->\n\n")}\n\n<!-- end columns -->`;
  },
});

export const Column = Node.create({
  name: "column",
  content: "block+",
  isolating: true,
  parseHTML: () => [{ tag: "div[data-column]" }],
  renderHTML: ({ HTMLAttributes }) => [
    "div",
    mergeAttributes({ "data-column": "" }, HTMLAttributes),
    0,
  ],
  addKeyboardShortcuts() {
    return {
      // on the empty first line of a column that holds nothing else, the column goes
      Backspace: ({ editor }) => {
        const { $from, empty } = editor.state.selection;
        const d = columnDepth($from);
        if (!d || !empty || $from.parentOffset || $from.depth !== d + 1) return false;
        const column = $from.node(d);
        return column.childCount === 1 && !column.firstChild!.content.size && dropColumn(editor);
      },
    };
  },
});

function columnDepth($pos: ResolvedPos) {
  for (let d = $pos.depth; d > 0; d--) if ($pos.node(d).type.name === "column") return d;
  return 0;
}

export function columnsAt(editor: Editor) {
  const { $from } = editor.state.selection;
  const d = columnDepth($from);
  if (!d) return null;
  const node = $from.node(d - 1);
  return {
    node,
    pos: $from.before(d - 1),
    index: $from.index(d - 1),
    full: node.childCount >= MOST,
  };
}

export const emptyColumns = (count: number): JSONContent => ({
  type: "columns",
  content: Array.from({ length: count }, () => ({
    type: "column",
    content: [{ type: "paragraph" }],
  })),
});

export function addColumn(editor: Editor) {
  const at = columnsAt(editor);
  if (!at || at.full) return false;
  const { schema, tr } = editor.state;
  let pos = at.pos + 1;
  for (let i = 0; i <= at.index; i++) pos += at.node.child(i).nodeSize;
  tr.insert(pos, schema.nodes.column!.createAndFill()!);
  editor.view.dispatch(tr.setSelection(TextSelection.near(tr.doc.resolve(pos + 1))));
  return true;
}

// what stood in the column goes on in the one before it. of two columns, one is no columns
export function dropColumn(editor: Editor) {
  const at = columnsAt(editor);
  if (!at) return false;
  const { tr } = editor.state;
  const all = at.node.children.map((c) => c.content);
  const blank = (f: Fragment) => f.childCount === 1 && !f.firstChild!.content.size && f.size === 2;
  const gone = all[at.index]!;
  const into = at.index ? at.index - 1 : 1;
  const both = at.index ? [all[into]!, gone] : [gone, all[into]!];
  const kept = both.filter((f) => !blank(f));
  all[into] = Fragment.from(kept.length ? kept.flatMap((f) => [...f.content]) : both[0]!);
  all.splice(at.index, 1);
  const { columns, column } = editor.state.schema.nodes;
  const next =
    all.length < 2
      ? all[0]!
      : columns!.create(
          null,
          all.map((c) => column!.create(null, c)),
        );
  tr.replaceWith(at.pos, at.pos + at.node.nodeSize, next);
  tr.setSelection(TextSelection.near(tr.doc.resolve(at.pos + 1)));
  editor.view.dispatch(tr);
  return true;
}
