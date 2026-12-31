import { type Editor, mergeAttributes, Node } from "@tiptap/core";
import type { Node as PMNode } from "@tiptap/pm/model";

export type Entry = { pos: number; level: number; text: string };

export function headingsIn(doc: PMNode) {
  const out: Entry[] = [];
  doc.forEach((n, pos) => {
    // the line of a toggle can be a heading too
    const inside = n.type.name === "toggle";
    const h = inside ? n.firstChild! : n;
    if (h.type.name === "heading" && h.textContent.trim())
      out.push({ pos: inside ? pos + 1 : pos, level: h.attrs.level, text: h.textContent });
  });
  return out;
}

export function goTo(editor: Editor, pos: number) {
  const dom = editor.view.nodeDOM(pos);
  if (!(dom instanceof HTMLElement)) return;
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  dom.scrollIntoView({ block: "start", behavior: calm ? "auto" : "smooth" });
  editor
    .chain()
    .setTextSelection(pos + 1)
    .focus(null, { scrollIntoView: false })
    .run();
}

// the headings of the page as a list of links, always as they are now
export const Contents = Node.create({
  name: "contents",
  group: "block",
  atom: true,
  draggable: true,
  parseHTML: () => [{ tag: "nav[data-contents]" }],
  renderHTML: ({ HTMLAttributes }) => [
    "nav",
    mergeAttributes({ "data-contents": "" }, HTMLAttributes),
  ],
  addNodeView() {
    return ({ editor }) => {
      const dom = document.createElement("nav");
      dom.className = "doc-contents";
      dom.contentEditable = "false";
      dom.setAttribute("aria-label", "Contents of this page");
      let was = "";
      const show = () => {
        const list = headingsIn(editor.state.doc);
        const now = JSON.stringify(list.map((h) => [h.level, h.text]));
        if (now === was) return;
        was = now;
        const top = Math.min(...list.map((h) => h.level));
        const rows = list.map((h, i) => {
          const row = document.createElement("button");
          row.type = "button";
          row.textContent = h.text;
          row.style.paddingInlineStart = `${0.375 + (h.level - top)}rem`;
          row.addEventListener("click", () => goTo(editor, headingsIn(editor.state.doc)[i]!.pos));
          return row;
        });
        dom.replaceChildren(...(rows.length ? rows : ["Headings of this page are listed here."]));
      };
      show();
      editor.on("update", show);
      return {
        dom,
        stopEvent: (e) => e.type === "click" || e.type === "mousedown",
        ignoreMutation: () => true,
        destroy: () => void editor.off("update", show),
      };
    };
  },
  markdownTokenizer: {
    name: "contents",
    level: "block",
    start: "[TOC]",
    tokenize(src) {
      const raw = /^\[TOC\][ \t]*(?:\n|$)/.exec(src)?.[0];
      return raw ? { type: "contents", raw } : undefined;
    },
  },
  parseMarkdown: (_, h) => h.createNode("contents"),
  renderMarkdown: () => "[TOC]",
});
