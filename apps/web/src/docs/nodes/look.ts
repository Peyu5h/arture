import { Extension, type JSONContent, Mark, mergeAttributes } from "@tiptap/core";

declare module "@tiptap/core" {
  interface Commands<ReturnType> {
    look: { setAlign: (align: Align) => ReturnType; setInk: (ink: Ink | null) => ReturnType };
  }
}

export const ALIGNS = ["left", "center", "right", "justify"] as const;
export type Align = (typeof ALIGNS)[number];
export const INKS = ["grey", "red", "orange", "green", "blue", "purple"] as const;
export type Ink = (typeof INKS)[number];

const isAlign = (v: unknown): v is Align => ALIGNS.includes(v as Align);
const isInk = (v: unknown): v is Ink => INKS.includes(v as Ink);

// a colour by its name, so that it can be read on a light page and on a dark one
export const InkMark = Mark.create({
  name: "ink",
  // the marks around the words, not the ones inside code
  excludes: "ink",
  addAttributes: () => ({
    ink: {
      default: "grey",
      parseHTML: (el: HTMLElement) => el.dataset.ink,
      renderHTML: (a: { ink?: string }) => ({ "data-ink": a.ink }),
    },
  }),
  parseHTML: () => [
    { tag: "span[data-ink]", getAttrs: (el) => (isInk(el.dataset.ink) ? null : false) },
  ],
  renderHTML: ({ HTMLAttributes }) => ["span", mergeAttributes(HTMLAttributes), 0],
  addCommands() {
    return {
      setInk:
        (ink) =>
        ({ commands }) =>
          ink ? commands.setMark(this.name, { ink }) : commands.unsetMark(this.name),
    };
  },
  markdownTokenizer: {
    name: "ink",
    level: "inline",
    start: "<span data-ink",
    tokenize(src, _, lexer) {
      const [raw, ink, words] = /^<span data-ink="(\w+)">([\s\S]*?)<\/span>/.exec(src) ?? [];
      return raw && isInk(ink)
        ? { type: "ink", raw, ink, tokens: lexer.inlineTokens(words!) }
        : undefined;
    },
  },
  parseMarkdown: (token, h) =>
    h.applyMark("ink", h.parseInline(token.tokens ?? []), { ink: token.ink }),
  renderMarkdown: (node: JSONContent, h) =>
    `<span data-ink="${node.attrs?.ink}">${h.renderChildren(node)}</span>`,
});

const LINES = ["paragraph", "heading"];
const KEYS: Record<string, Align> = { l: "left", e: "center", r: "right" };

export const Aligned = Extension.create({
  name: "aligned",
  addGlobalAttributes: () => [
    {
      types: LINES,
      attributes: {
        align: {
          default: null,
          parseHTML: (el: HTMLElement) => {
            const v = el.style.textAlign;
            return isAlign(v) && v !== "left" ? v : null;
          },
          renderHTML: (a) => (a.align ? { style: `text-align: ${a.align}` } : {}),
        },
      },
    },
  ],
  addCommands: () => ({
    setAlign:
      (align) =>
      ({ commands }) =>
        LINES.map((t) =>
          commands.updateAttributes(t, { align: align === "left" ? null : align }),
        ).some(Boolean),
  }),
  addKeyboardShortcuts() {
    return Object.fromEntries(
      Object.entries(KEYS).map(([key, align]) => [
        `Mod-Shift-${key}`,
        () => this.editor.commands.setAlign(align),
      ]),
    );
  },
});
