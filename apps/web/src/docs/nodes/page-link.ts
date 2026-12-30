import { type JSONContent, mergeAttributes, Node } from "@tiptap/core";
import { NodeSelection } from "@tiptap/pm/state";
import { docHref, type LocalDoc, localDocs, UNTITLED_DOC } from "@/lib/local-docs";
import { svg } from "./icons";

const ADDRESS = /^(https?:\/\/[^/]+)?\/app\/[wdv]\/([\w-]+)$/;
const origin = () => globalThis.location?.origin ?? "";

// the document, design or video on this device that an address opens
export function pageAt(href: string) {
  const [, host, id] = ADDRESS.exec(href.trim()) ?? [];
  return id && (!host || host === origin()) ? localDocs.get(id) : undefined;
}
export const linkTo = (d: Pick<LocalDoc, "id" | "title">): JSONContent => ({
  type: "pageLink",
  attrs: { id: d.id, title: d.title },
});
const titleOf = (n: Pick<JSONContent, "attrs">) =>
  localDocs.get(n.attrs?.id)?.title ?? String(n.attrs?.title);
// for files other people read, where the address of a page on this device leads nowhere
export const pageName = (n: JSONContent): JSONContent => ({
  type: "text",
  text: titleOf(n) || "Untitled",
});

// the name of another page in the middle of a line. it follows when that page is renamed
export const PageLink = Node.create({
  name: "pageLink",
  group: "inline",
  inline: true,
  atom: true,

  addAttributes: () => ({
    id: { default: "", parseHTML: (el: HTMLElement) => el.dataset.page ?? "", rendered: false },
    // kept for a device that does not have the page
    title: { default: "", rendered: false },
  }),
  parseHTML: () => [
    {
      tag: "a[href]",
      // before the plain link has a look at it
      priority: 60,
      getAttrs: (el) => {
        const href = el.getAttribute("href") ?? "";
        const said = el.textContent;
        const page = pageAt(href);
        // words of its own stay a link with those words
        if (!el.dataset.page && said !== href && said !== page?.title) return false;
        const id = page?.id ?? el.dataset.page;
        return id ? { id, title: page?.title ?? said } : false;
      },
    },
  ],
  renderHTML: ({ node, HTMLAttributes }) => {
    const { id } = node.attrs;
    const href = origin() + docHref(localDocs.get(id) ?? { id, kind: "doc" });
    return ["a", mergeAttributes(HTMLAttributes, { href, "data-page": id }), titleOf(node)];
  },
  renderText: ({ node }) => titleOf(node),

  addNodeView() {
    return ({ node, editor, getPos }) => {
      const { id } = node.attrs;
      let { title } = node.attrs;
      const dom = document.createElement("a");
      const sign = document.createElement("span");
      const name = document.createElement("span");
      dom.className = "doc-page";
      dom.draggable = false;
      sign.className = "doc-page-sign";
      dom.append(sign, name);
      const show = () => {
        const here = localDocs.get(id);
        if (here) dom.href = docHref(here);
        else dom.removeAttribute("href");
        dom.title = here ? "" : "Not on this device";
        sign.innerHTML = svg(
          here?.kind === "video" ? "video" : here && !here.kind ? "design" : "page",
        );
        name.textContent = here?.title ?? (title === UNTITLED_DOC ? "Deleted page" : title);
        if (here && here.title !== title) setTimeout(keep);
      };
      // the name is written down, for when the page is gone
      const keep = () => {
        const pos = editor.isDestroyed ? undefined : getPos();
        const now = localDocs.get(id)?.title;
        if (pos === undefined || !now || now === title) return;
        const { tr } = editor.state;
        editor.view.dispatch(tr.setNodeAttribute(pos, "title", now).setMeta("addToHistory", false));
      };
      show();
      return {
        dom,
        update(n) {
          if (n.type.name !== "pageLink" || n.attrs.id !== id) return false;
          title = n.attrs.title;
          return true;
        },
        ignoreMutation: () => true,
        destroy: localDocs.subscribe(show),
      };
    };
  },

  addKeyboardShortcuts() {
    return {
      // enter would take the place of what is selected
      Enter: ({ editor }) => {
        const { selection } = editor.state;
        if (!(selection instanceof NodeSelection) || selection.node.type !== this.type)
          return false;
        (editor.view.nodeDOM(selection.from) as HTMLElement).click();
        return true;
      },
    };
  },

  renderMarkdown: (node: JSONContent) => {
    const here = localDocs.get(node.attrs?.id);
    const title = titleOf(node).replace(/([[\]])/g, "\\$1");
    return here ? `[${title}](${origin()}${docHref(here)})` : title;
  },
});
