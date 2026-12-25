import { type JSONContent, mergeAttributes, Node } from "@tiptap/core";
import { docHref, localDocs } from "@/lib/local-docs";
import { designShot } from "../designs";
import { figure, widthAttr } from "./figure";
import { svg } from "./icons";

// one of the person's own designs, drawn as it is now; a click opens it
export const Design = Node.create({
  name: "design",
  group: "block",
  atom: true,
  draggable: true,

  addAttributes: () => ({
    id: {
      default: "",
      parseHTML: (el: HTMLElement) => el.dataset.design ?? "",
      renderHTML: (a: { id?: string }) => ({ "data-design": a.id }),
    },
    // kept for a device that does not have the design
    title: {
      default: "",
      parseHTML: (el: HTMLElement) => el.textContent ?? "",
      rendered: false,
    },
    w: { default: 1, parseHTML: (el: HTMLElement) => Number(el.dataset.w) || 1, rendered: false },
    h: { default: 1, parseHTML: (el: HTMLElement) => Number(el.dataset.h) || 1, rendered: false },
    width: widthAttr,
  }),

  parseHTML: () => [{ tag: "figure[data-design]" }],
  renderHTML: ({ node, HTMLAttributes }) => [
    "figure",
    mergeAttributes(HTMLAttributes, { "data-w": node.attrs.w, "data-h": node.attrs.h }),
    node.attrs.title,
  ],

  addNodeView() {
    return ({ node, editor, getPos }) => {
      const { id } = node.attrs;
      const f = figure(editor, getPos, node.attrs.width);
      const link = document.createElement("a");
      const image = document.createElement("img");
      const name = document.createElement("figcaption");
      f.dom.dataset.design = id;
      f.dom.contentEditable = "false";
      link.href = docHref({ id, kind: undefined });
      link.target = "_blank";
      link.draggable = false;
      image.draggable = false;
      image.alt = "";
      link.append(image);
      f.frame.prepend(link);
      f.dom.append(f.frame, name);

      let drawn = 0;
      let timer = 0;
      const label = () => {
        const here = localDocs.get(id);
        const title = here?.title ?? node.attrs.title;
        link.setAttribute("aria-label", `Open the design ${title}`);
        f.dom.toggleAttribute("data-missing", !here);
        name.innerHTML = svg("open");
        name.append(here ? title : `${title} is not on this device`);
        return here;
      };
      const size = (w: number, h: number) => {
        link.style.aspectRatio = `${w} / ${h}`;
      };
      const show = async () => {
        const here = label();
        if (!here || here.updatedAt === drawn) return;
        drawn = here.updatedAt;
        if (!image.src) image.src = localDocs.thumb(id) ?? "";
        const shot = await designShot(id);
        if (!shot) {
          drawn = 0;
          return;
        }
        image.src = shot.url;
        size(shot.w, shot.h);
      };
      size(node.attrs.w, node.attrs.h);
      void show();
      // another tab saves a design in several small steps
      const off = localDocs.subscribe(() => {
        clearTimeout(timer);
        timer = window.setTimeout(show, 300);
      });
      return {
        dom: f.dom,
        update(n) {
          if (n.type.name !== "design" || n.attrs.id !== id) return false;
          f.size(n.attrs.width);
          return true;
        },
        stopEvent: (e) => e.type === "click" || e.type === "pointerdown",
        ignoreMutation: () => true,
        destroy() {
          off();
          clearTimeout(timer);
        },
      };
    };
  },

  // the export swaps `file` in for the picture it wrote next to the text
  renderMarkdown: (node: JSONContent) => {
    const { title, file } = node.attrs ?? {};
    return file ? `![${title}](${file})` : String(title);
  },
});
