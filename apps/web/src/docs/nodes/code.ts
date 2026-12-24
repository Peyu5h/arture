import { CodeBlock as Base } from "@tiptap/extension-code-block";
import type { Node as PmNode } from "@tiptap/pm/model";
import { Plugin, PluginKey } from "@tiptap/pm/state";
import { Decoration, DecorationSet } from "@tiptap/pm/view";
import { svg } from "./icons";
import { languageOf, languages } from "./languages";

type Paint = { from: number; to: number; class: string }[];
type Painter = (code: string, language: string) => Paint | null;

const KEY = new PluginKey<DecorationSet>("code-colours");
let paint: Painter | null = null;
// a block that did not change keeps its colours
const known = new WeakMap<PmNode, Paint>();

function decorate(doc: PmNode, missing: Set<string>) {
  const out: Decoration[] = [];
  doc.descendants((node, pos) => {
    if (node.type.name !== "codeBlock") return !node.isTextblock;
    const language = languageOf(node.attrs.language);
    if (!language || !node.content.size) return false;
    let colours = known.get(node);
    if (!colours) {
      const made = paint?.(node.textContent, language);
      if (!made) return !missing.add(language);
      known.set(node, made);
      colours = made;
    }
    for (const c of colours)
      out.push(Decoration.inline(pos + 1 + c.from, pos + 1 + c.to, { class: c.class }));
    return false;
  });
  return DecorationSet.create(doc, out);
}

// the colours are a download of their own, a small one for each language in the document
function colours() {
  const wanted = new Set<string>();
  const asked = new Set<string>();
  return new Plugin<DecorationSet>({
    key: KEY,
    state: {
      init: (_, s) => decorate(s.doc, wanted),
      apply: (tr, old) => (tr.docChanged || tr.getMeta(KEY) ? decorate(tr.doc, wanted) : old),
    },
    props: { decorations: (s) => KEY.getState(s) },
    view(view) {
      let open = true;
      const fetch = () => {
        for (const id of wanted) {
          wanted.delete(id);
          if (asked.has(id)) continue;
          asked.add(id);
          void import("./colours").then(async (m) => {
            await m.learn(id);
            paint = m.paint;
            if (open)
              view.dispatch(view.state.tr.setMeta(KEY, true).setMeta("addToHistory", false));
          });
        }
      };
      fetch();
      return {
        update: fetch,
        destroy() {
          open = false;
        },
      };
    },
  });
}

export const CodeBlock = Base.extend({
  addNodeView() {
    return ({ node, editor, getPos }) => {
      const dom = document.createElement("div");
      const bar = document.createElement("div");
      const pick = document.createElement("select");
      const copy = document.createElement("button");
      const pre = document.createElement("pre");
      const contentDOM = document.createElement("code");
      dom.className = "doc-code";
      bar.className = "doc-code-bar";
      bar.contentEditable = "false";
      pick.setAttribute("aria-label", "Code language");
      pick.append(new Option("Plain text", ""), ...languages.map((l) => new Option(l.label, l.id)));
      pick.addEventListener("change", () => {
        const { tr } = editor.state;
        editor.view.dispatch(tr.setNodeAttribute(getPos()!, "language", pick.value || null));
        editor.commands.focus(undefined, { scrollIntoView: false });
      });
      copy.type = "button";
      copy.setAttribute("aria-label", "Copy code");
      copy.innerHTML = svg("copy");
      copy.addEventListener("click", async () => {
        await navigator.clipboard.writeText(contentDOM.textContent ?? "");
        copy.innerHTML = svg("check");
        setTimeout(() => {
          copy.innerHTML = svg("copy");
        }, 1200);
      });
      const show = (n: PmNode) => {
        pick.value = languageOf(n.attrs.language) ?? "";
      };
      show(node);
      bar.append(pick, copy);
      pre.append(contentDOM);
      pre.spellcheck = false;
      dom.append(bar, pre);
      return {
        dom,
        contentDOM,
        update(n) {
          if (n.type.name !== "codeBlock") return false;
          show(n);
          return true;
        },
        stopEvent: (e) => bar.contains(e.target as globalThis.Node),
        ignoreMutation: (m) => m.type !== "selection" && !contentDOM.contains(m.target),
      };
    };
  },
  addProseMirrorPlugins() {
    return [...(this.parent?.() ?? []), colours()];
  },
});
