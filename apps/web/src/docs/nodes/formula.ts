import {
  InputRule,
  type JSONContent,
  mergeAttributes,
  Node,
  type NodeViewRenderer,
} from "@tiptap/core";
import { NodeSelection, TextSelection } from "@tiptap/pm/state";

// the letters and rules of formulas, read once a page has one
let ready: Promise<typeof import("katex").default> | undefined;
const katex = () => {
  ready ??= Promise.all([import("katex"), import("katex/dist/katex.min.css")]).then(
    ([k]) => k.default,
  );
  return ready;
};

async function draw(el: HTMLElement, tex: string, block: boolean) {
  if (!tex.trim()) {
    el.textContent = block ? "Add an equation" : "x";
    el.dataset.empty = "";
    return;
  }
  const k = await katex();
  delete el.dataset.empty;
  k.render(tex, el, { displayMode: block, throwOnError: false, errorColor: "var(--danger-text)" });
}

// a formula shows as it is set; chosen, it shows what it is written as, to be changed there
const view =
  (block: boolean): NodeViewRenderer =>
  ({ node, editor, getPos }) => {
    let tex: string = node.attrs.tex;
    const dom = document.createElement(block ? "div" : "span");
    const shown = document.createElement(block ? "div" : "span");
    const field = document.createElement("textarea");
    dom.className = block ? "doc-equation" : "doc-math";
    dom.contentEditable = "false";
    field.rows = 1;
    field.spellcheck = false;
    field.setAttribute("aria-label", "Formula, in LaTeX");
    field.placeholder = "E = mc^2";
    dom.append(shown);
    void draw(shown, tex, block);

    const leave = () => {
      const { state, view } = editor;
      const after = state.doc.resolve(getPos()! + node.nodeSize);
      view.dispatch(state.tr.setSelection(TextSelection.near(after)));
      view.focus();
    };
    field.addEventListener("input", () => void draw(shown, field.value, block));
    // also left by a change to the page, which has to be over first
    field.addEventListener("blur", () => {
      const next = field.value.trim();
      queueMicrotask(() => {
        const pos = getPos();
        if (next === tex || pos === undefined || editor.isDestroyed) return;
        editor.view.dispatch(editor.state.tr.setNodeAttribute(pos, "tex", next));
      });
    });
    field.addEventListener("keydown", (e) => {
      const done = e.key === "Escape" || (e.key === "Enter" && !(block && e.shiftKey));
      if (!done) return;
      e.preventDefault();
      leave();
    });
    return {
      dom,
      update(n) {
        if (n.type.name !== node.type.name) return false;
        if (n.attrs.tex !== tex) {
          tex = n.attrs.tex;
          field.value = tex;
          void draw(shown, tex, block);
        }
        return true;
      },
      selectNode() {
        dom.classList.add("ProseMirror-selectednode");
        if (!editor.isEditable) return;
        field.value = tex;
        dom.append(field);
        field.focus({ preventScroll: true });
        field.setSelectionRange(tex.length, tex.length);
      },
      deselectNode() {
        dom.classList.remove("ProseMirror-selectednode");
        field.remove();
      },
      stopEvent: (e) => e.target === field,
      ignoreMutation: () => true,
    };
  };

// other pages keep what a formula is written as beside it
const texOf = (el: HTMLElement) =>
  el.dataset.tex ??
  el.querySelector('annotation[encoding="application/x-tex"]')?.textContent?.trim() ??
  "";
const attrs = () => ({ tex: { default: "", parseHTML: texOf, rendered: false } });

// a formula on a line of its own
export const Equation = Node.create({
  name: "equation",
  group: "block",
  atom: true,
  draggable: true,
  addAttributes: attrs,
  parseHTML: () => [{ tag: "div[data-equation]" }, { tag: ".katex-display" }],
  renderHTML: ({ node, HTMLAttributes }) => [
    "div",
    mergeAttributes(HTMLAttributes, { "data-equation": "", "data-tex": node.attrs.tex }),
    node.attrs.tex,
  ],
  addInputRules() {
    return [
      new InputRule({
        find: /^\$\$\s$/,
        handler: ({ state: { tr, doc }, range }) => {
          const { $from } = tr.selection;
          tr.replaceWith($from.before(), $from.after(), this.type.create());
          tr.setSelection(NodeSelection.create(tr.doc, doc.resolve(range.from).before()));
        },
      }),
    ];
  },
  addNodeView: () => view(true),
  markdownTokenizer: {
    name: "equation",
    level: "block",
    start: "$$",
    tokenize(src) {
      const [raw, tex] = /^\$\$[ \t]*\n?([\s\S]+?)\n?[ \t]*\$\$[ \t]*(?:\n|$)/.exec(src) ?? [];
      return raw && tex ? { type: "equation", raw, tex: tex.trim() } : undefined;
    },
  },
  parseMarkdown: (token, h) => h.createNode("equation", { tex: token.tex }),
  renderMarkdown: (node: JSONContent) => `$$\n${node.attrs?.tex}\n$$`,
});

// and one in the middle of a line. a price is no formula: nothing stands beside the inner side of
// its signs, and no digit follows it
export const INLINE = /\$([^\s$](?:[^$\n]*[^\s$])?)\$(?!\d)/;
export const Formula = Node.create({
  name: "formula",
  group: "inline",
  inline: true,
  atom: true,
  addAttributes: attrs,
  parseHTML: () => [{ tag: "span[data-formula]" }, { tag: ".katex" }, { tag: "math" }],
  renderHTML: ({ node, HTMLAttributes }) => [
    "span",
    mergeAttributes(HTMLAttributes, { "data-formula": "", "data-tex": node.attrs.tex }),
    node.attrs.tex,
  ],
  addInputRules() {
    return [
      new InputRule({
        find: new RegExp(`${INLINE.source}$`),
        handler: ({ state: { tr }, range, match }) => {
          tr.replaceWith(range.from, range.to, this.type.create({ tex: match[1] }));
        },
      }),
    ];
  },
  addNodeView: () => view(false),
  markdownTokenizer: {
    name: "formula",
    level: "inline",
    start: "$",
    tokenize(src) {
      const [raw, tex] = new RegExp(`^${INLINE.source}`).exec(src) ?? [];
      return raw ? { type: "formula", raw, tex } : undefined;
    },
  },
  parseMarkdown: (token, h) => h.createNode("formula", { tex: token.tex }),
  renderMarkdown: (node: JSONContent) => `$${node.attrs?.tex}$`,
});
