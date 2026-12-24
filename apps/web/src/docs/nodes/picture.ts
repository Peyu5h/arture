import { type JSONContent, mergeAttributes, Node } from "@tiptap/core";
import { TextSelection } from "@tiptap/pm/state";
import { pictureUrl } from "../pictures";
import { figure, widthAttr } from "./figure";

const img = (el: HTMLElement) => (el.matches("img") ? el : el.querySelector("img"));
const attr = (name: string) => (el: HTMLElement) => img(el)?.getAttribute(name) ?? "";
const px = (name: string) => (el: HTMLElement) => Number.parseInt(attr(name)(el), 10) || 0;
const ok = (el: HTMLElement) => (/^(https?|local):/.test(attr("src")(el)) ? null : false);

// a picture with its caption; the file itself lives beside the document, never in it
export const Picture = Node.create({
  name: "picture",
  group: "block",
  content: "inline*",
  isolating: true,
  draggable: true,

  addAttributes: () => ({
    src: { default: "", parseHTML: attr("src"), rendered: false },
    url: {
      default: null,
      parseHTML: (el: HTMLElement) => img(el)?.dataset.url ?? null,
      rendered: false,
    },
    alt: { default: "", parseHTML: attr("alt"), rendered: false },
    w: { default: 0, parseHTML: px("width"), rendered: false },
    h: { default: 0, parseHTML: px("height"), rendered: false },
    width: widthAttr,
  }),

  parseHTML: () => [
    { tag: "figure[data-picture]", getAttrs: ok, contentElement: "figcaption" },
    // a picture from anywhere else has no caption of its own
    { tag: "img[src]", getAttrs: ok },
  ],
  renderHTML({ node, HTMLAttributes }) {
    const { src, url, alt, w, h } = node.attrs;
    return [
      "figure",
      mergeAttributes({ "data-picture": "" }, HTMLAttributes),
      ["img", { src, alt, "data-url": url, width: w || null, height: h || null }],
      ["figcaption", 0],
    ];
  },

  addNodeView() {
    return ({ node, editor, getPos }) => {
      const f = figure(editor, getPos, node.attrs.width);
      const image = document.createElement("img");
      const contentDOM = document.createElement("figcaption");
      f.dom.dataset.picture = "";
      image.draggable = false;
      let shown = "";
      const show = (n: typeof node) => {
        const { src, url, alt, w, h, width } = n.attrs;
        f.size(width);
        image.alt = alt;
        if (w && h) Object.assign(image, { width: w, height: h });
        contentDOM.dataset.empty = String(!n.content.size);
        if (shown === src) return;
        shown = src;
        void pictureUrl(src, url).then((at) => {
          f.dom.toggleAttribute("data-missing", !at);
          if (at) image.src = at;
        });
      };
      image.addEventListener("error", () => f.dom.setAttribute("data-missing", ""));
      image.addEventListener("load", () => f.dom.removeAttribute("data-missing"));
      f.frame.prepend(image);
      f.dom.append(f.frame, contentDOM);
      show(node);
      f.frame.addEventListener("click", () => editor.commands.setNodeSelection(getPos()!));
      return {
        dom: f.dom,
        contentDOM,
        update(n) {
          if (n.type !== node.type) return false;
          show(n);
          return true;
        },
        ignoreMutation: (m) => m.type !== "selection" && !contentDOM.contains(m.target),
      };
    };
  },

  addKeyboardShortcuts() {
    return {
      // a caption is one line; enter goes on below the picture
      Enter: ({ editor }) => {
        const { $from } = editor.state.selection;
        if ($from.parent.type !== this.type) return false;
        return editor.commands.command(({ tr, state }) => {
          const at = $from.after();
          tr.insert(at, state.schema.nodes.paragraph!.create());
          tr.setSelection(TextSelection.create(tr.doc, at + 1)).scrollIntoView();
          return true;
        });
      },
      Backspace: ({ editor }) => {
        const { $from, empty } = editor.state.selection;
        if (!empty || $from.parent.type !== this.type || $from.parentOffset) return false;
        return editor.commands.setNodeSelection($from.before());
      },
    };
  },

  markdownTokenName: "image",
  parseMarkdown: (token, h) => {
    const src = String(token.href ?? "");
    if (!/^(https?|local):/.test(src)) return [];
    const title = String(token.title ?? "");
    return h.createNode(
      "picture",
      { src, alt: token.text ?? "" },
      title ? [h.createTextNode(title)] : [],
    );
  },
  renderMarkdown: (node: JSONContent) => {
    const words = (node.content ?? []).map((c) => c.text ?? "").join("");
    const { src, url, alt } = node.attrs ?? {};
    const title = words ? ` "${words.replace(/"/g, "'")}"` : "";
    return `![${alt || words}](${node.attrs?.file ?? url ?? src}${title})`;
  },
});
