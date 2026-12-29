import {
  type Editor,
  type JSONContent,
  mergeAttributes,
  Node,
  wrappingInputRule,
} from "@tiptap/core";
import { Fragment, type Node as PMNode } from "@tiptap/pm/model";
import { TextSelection } from "@tiptap/pm/state";
import { svg } from "./icons";

declare module "@tiptap/core" {
  interface Commands<ReturnType> {
    toggle: { setToggle: () => ReturnType };
  }
}

// the toggle whose first line has the caret
function lineOf(editor: Editor) {
  const { $from, empty } = editor.state.selection;
  const depth = $from.depth - 1;
  if (depth < 1 || $from.node(depth).type.name !== "toggle" || $from.index(depth)) return null;
  return { node: $from.node(depth), pos: $from.before(depth), $from, empty };
}

// open or shut is remembered with the page, but it is no edit to undo
export function openToggle(editor: Editor, pos: number, open: boolean) {
  const node = editor.state.doc.nodeAt(pos);
  if (!node || node.attrs.open === open) return;
  const tr = editor.state.tr.setNodeAttribute(pos, "open", open).setMeta("addToHistory", false);
  const { from } = tr.selection;
  const inside = pos + 1 + node.firstChild!.nodeSize;
  // the caret does not stay behind in what is hidden
  if (!open && from >= inside && from < pos + node.nodeSize)
    tr.setSelection(TextSelection.create(tr.doc, inside - 1));
  editor.view.dispatch(tr);
}

// whatever hides a place in the text opens up
export function reveal(editor: Editor, pos: number) {
  const $pos = editor.state.doc.resolve(pos);
  for (let d = $pos.depth; d > 0; d--)
    if ($pos.node(d).type.name === "toggle") openToggle(editor, $pos.before(d), true);
}

// a line that opens and shuts what stands under it. its first child is the line
export const Toggle = Node.create({
  name: "toggle",
  group: "block",
  content: "(paragraph | heading) block*",
  defining: true,

  addAttributes: () => ({
    open: {
      default: true,
      parseHTML: (el: HTMLElement) => el.dataset.open !== "false",
      renderHTML: (a: { open?: boolean }) => ({ "data-open": String(a.open !== false) }),
    },
  }),
  parseHTML: () => [{ tag: "div[data-toggle]" }],
  renderHTML: ({ HTMLAttributes }) => [
    "div",
    mergeAttributes({ "data-toggle": "" }, HTMLAttributes),
    0,
  ],

  addCommands() {
    return {
      setToggle:
        () =>
        ({ commands }) =>
          commands.wrapIn(this.name),
    };
  },
  addInputRules() {
    return [wrappingInputRule({ find: /^>>\s$/, type: this.type })];
  },

  addNodeView() {
    return ({ node, editor, getPos }) => {
      const dom = document.createElement("div");
      const mark = document.createElement("button");
      const contentDOM = document.createElement("div");
      dom.className = "doc-toggle";
      mark.type = "button";
      mark.className = "doc-turn";
      mark.contentEditable = "false";
      mark.innerHTML = svg("turn");
      const show = (n: PMNode) => {
        const open = n.attrs.open !== false;
        dom.dataset.open = String(open);
        mark.setAttribute("aria-expanded", String(open));
        mark.setAttribute("aria-label", n.firstChild?.textContent || "Toggle");
      };
      mark.addEventListener("mousedown", (e) => e.preventDefault());
      mark.addEventListener("click", () =>
        openToggle(editor, getPos()!, dom.dataset.open === "false"),
      );
      show(node);
      dom.append(mark, contentDOM);
      return {
        dom,
        contentDOM,
        update(n) {
          if (n.type.name !== "toggle") return false;
          show(n);
          return true;
        },
        ignoreMutation: (m) => !contentDOM.contains(m.target) && m.type !== "selection",
      };
    };
  },

  addKeyboardShortcuts() {
    return {
      // what stands behind the caret goes in under the line, or into a toggle of its own while
      // this one is shut
      Enter: ({ editor }) => {
        const at = lineOf(editor);
        if (!at?.empty) return false;
        const { node, pos, $from } = at;
        if (!node.firstChild!.content.size)
          return node.childCount === 1 ? editor.commands.lift(this.name) : false;
        return editor.commands.command(({ tr, state }) => {
          const { paragraph, toggle } = state.schema.nodes;
          const rest = $from.parent.content.cut($from.parentOffset);
          const line = paragraph!.create(null, rest);
          const end = $from.end();
          tr.delete($from.pos, end);
          const open = node.attrs.open !== false;
          const gap = open ? tr.mapping.map($from.after()) : tr.mapping.map(pos + node.nodeSize);
          tr.insert(gap, open ? line : toggle!.create(null, line));
          tr.setSelection(TextSelection.create(tr.doc, gap + (open ? 1 : 2))).scrollIntoView();
          return true;
        });
      },
      Backspace: ({ editor }) => {
        const at = lineOf(editor);
        if (!at?.empty || at.$from.parentOffset) return false;
        return editor.commands.command(({ tr }) => {
          const { node, pos } = at;
          tr.replaceWith(pos, pos + node.nodeSize, Fragment.from(node.content));
          tr.setSelection(TextSelection.create(tr.doc, pos + 1));
          return true;
        });
      },
      "Mod-Enter": ({ editor }) => {
        const at = lineOf(editor);
        if (!at) return false;
        openToggle(editor, at.pos, at.node.attrs.open === false);
        return true;
      },
    };
  },

  // github shows these the same way
  markdownTokenizer: {
    name: "toggle",
    level: "block",
    start: "<details",
    tokenize(src, _, lexer) {
      const head = /^<details( open)?>\s*<summary>([\s\S]*?)<\/summary>[ \t]*\n?/.exec(src);
      if (!head) return;
      let deep = 1;
      const tags = /<(\/?)details\b[^>]*>/g;
      tags.lastIndex = head[0].length;
      for (let m = tags.exec(src); m; m = tags.exec(src)) {
        deep += m[1] ? -1 : 1;
        if (deep) continue;
        const [, level, line] = /^\s*(?:<h([1-3])>)?([\s\S]*?)(?:<\/h\1>)?\s*$/.exec(head[2]!)!;
        return {
          type: "toggle",
          raw: src.slice(0, tags.lastIndex),
          open: !!head[1],
          level: Number(level) || 0,
          line: lexer.inlineTokens(line!),
          tokens: lexer.blockTokens(src.slice(head[0].length, m.index).trim()),
        };
      }
    },
  },
  parseMarkdown: (token, h) => {
    const line = h.parseInline(token.line ?? []);
    const first = token.level
      ? h.createNode("heading", { level: token.level }, line)
      : h.createNode("paragraph", undefined, line);
    const body = (h.parseBlockChildren ?? h.parseChildren)(token.tokens ?? []);
    return h.createNode("toggle", { open: !!token.open }, [first, ...body]);
  },
  renderMarkdown: (node: JSONContent, h) => {
    const [first, ...body] = node.content ?? [];
    const line = h.renderChildren(first?.content ?? []);
    const { level } = first?.type === "heading" ? (first.attrs ?? {}) : {};
    const head = level ? `<h${level}>${line}</h${level}>` : line;
    const inner = body.map((c) => h.renderChildren([c])).join("\n\n");
    const open = node.attrs?.open === false ? "" : " open";
    return `<details${open}>\n<summary>${head}</summary>\n\n${inner ? `${inner}\n\n` : ""}</details>`;
  },
});
