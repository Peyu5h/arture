import { type JSONContent, mergeAttributes, Node } from "@tiptap/core";
import { Blockquote } from "@tiptap/extension-blockquote";
import { svg } from "./icons";

export const TONES = ["note", "tip", "warning"] as const;
export type Tone = (typeof TONES)[number];
const NAME: Record<Tone, string> = { note: "Note", tip: "Tip", warning: "Warning" };
// the other words github knows
const ALIAS: Record<string, Tone> = {
  tip: "tip",
  important: "tip",
  warning: "warning",
  caution: "warning",
};
const tone = (v: unknown): Tone => TONES.find((t) => t === v) ?? "note";

declare module "@tiptap/core" {
  interface Commands<ReturnType> {
    callout: { setCallout: (tone?: Tone) => ReturnType };
  }
}

export const Callout = Node.create({
  name: "callout",
  group: "block",
  content: "block+",
  defining: true,

  addAttributes: () => ({
    tone: {
      default: "note",
      parseHTML: (el: HTMLElement) => tone(el.dataset.callout),
      renderHTML: (a: { tone?: string }) => ({ "data-callout": tone(a.tone) }),
    },
  }),
  parseHTML: () => [{ tag: "div[data-callout]" }],
  renderHTML: ({ HTMLAttributes }) => ["div", mergeAttributes(HTMLAttributes), 0],

  addCommands() {
    return {
      setCallout:
        (t = "note") =>
        ({ commands }) =>
          commands.wrapIn(this.name, { tone: t }),
    };
  },

  addNodeView() {
    return ({ node, editor, getPos }) => {
      const dom = document.createElement("div");
      const mark = document.createElement("button");
      const contentDOM = document.createElement("div");
      mark.type = "button";
      mark.contentEditable = "false";
      const show = (t: Tone) => {
        dom.dataset.callout = t;
        mark.innerHTML = svg(t);
        mark.setAttribute("aria-label", `${NAME[t]}. Change the kind of callout`);
      };
      mark.addEventListener("mousedown", (e) => e.preventDefault());
      mark.addEventListener("click", () => {
        const next = TONES[(TONES.indexOf(tone(dom.dataset.callout)) + 1) % TONES.length];
        editor.commands.command(({ tr }) => {
          tr.setNodeAttribute(getPos()!, "tone", next);
          return true;
        });
      });
      show(tone(node.attrs.tone));
      dom.append(mark, contentDOM);
      return {
        dom,
        contentDOM,
        update(n) {
          if (n.type.name !== "callout") return false;
          show(tone(n.attrs.tone));
          return true;
        },
        ignoreMutation: (m) => !contentDOM.contains(m.target) && m.type !== "selection",
      };
    };
  },

  // the same words github and obsidian use for a callout inside a quote
  renderMarkdown: (node: JSONContent, h) => {
    const body = (node.content ?? []).map((c) => h.renderChildren([c])).join("\n\n");
    return [`[!${tone(node.attrs?.tone).toUpperCase()}]`, ...body.split("\n")]
      .map((l) => (l ? `> ${l}` : ">"))
      .join("\n");
  },
});

export const Quote = Blockquote.extend({
  parseMarkdown(token, h) {
    const body = (h.parseBlockChildren ?? h.parseChildren)(token.tokens ?? []);
    const [first, ...rest] = body;
    const lead = first?.content?.[0];
    const m = /^\[!(\w+)\]\s*/.exec(lead?.text ?? "");
    if (!first || !m) return h.createNode("blockquote", undefined, body);
    const words = lead!.text!.slice(m[0].length);
    const line = [...(words ? [{ ...lead, text: words }] : []), ...first.content!.slice(1)];
    const blocks = line.length ? [{ ...first, content: line }, ...rest] : rest;
    return h.createNode(
      "callout",
      { tone: ALIAS[m[1]!.toLowerCase()] ?? "note" },
      blocks.length ? blocks : [{ type: "paragraph" }],
    );
  },
});
