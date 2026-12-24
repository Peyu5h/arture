import type { JSONContent } from "@tiptap/core";
import { MarkdownManager } from "@tiptap/markdown";
import { content } from "../schema";

let manager: MarkdownManager | undefined;
const md = () => {
  manager ??= new MarkdownManager({ extensions: content });
  return manager;
};

// the serializer escapes these everywhere; where they cannot be read as markup they stay plain.
// they pass through as private characters, so code is never touched
const PLAIN: [RegExp, string, string][] = [
  [/&(?!#?\w+;)/g, "\uE000", "&"],
  [/<(?=[\s\d=-]|$)/g, "\uE001", "<"],
  [/(?<=\S.*)>/g, "\uE002", ">"],
  [/(?<=\w)_(?=\w)/g, "\uE003", "_"],
];

function plain(n: JSONContent): JSONContent {
  if (n.type === "codeBlock" || n.marks?.some((m) => m.type === "code")) return n;
  if (n.text) return { ...n, text: PLAIN.reduce((t, [re, sign]) => t.replace(re, sign), n.text) };
  return n.content ? { ...n, content: n.content.map(plain) } : n;
}

export function toMarkdown(doc: JSONContent) {
  const text = md().serialize(plain(doc)).trim();
  return `${PLAIN.reduce((t, [, sign, as]) => t.replaceAll(sign, as), text)}\n`;
}

const TEXT = new Set(["text", "hardBreak"]);

const trim = (p: JSONContent): JSONContent => ({
  ...p,
  ...(p.type === "paragraph" && {
    content: p.content!.map((c, i, all) => {
      const start = i ? c.text : c.text?.trimStart();
      return c.text ? { ...c, text: i === all.length - 1 ? start!.trimEnd() : start! } : c;
    }),
  }),
});

// a picture in the middle of a line has no place in our paragraphs: it becomes a block of its own
function lift(nodes: JSONContent[]): JSONContent[] {
  return nodes.flatMap((n) => {
    if (!n.content) return [n];
    const inner = lift(n.content);
    const parts: JSONContent[] = [];
    if (n.type !== "paragraph" || inner.every((c) => TEXT.has(c.type ?? "")))
      return [{ ...n, content: inner }];
    for (const c of inner) {
      const last = parts.at(-1);
      if (!TEXT.has(c.type ?? "")) parts.push(c);
      else if (last?.type === "paragraph") last.content!.push(c);
      else parts.push({ type: "paragraph", content: [c] });
    }
    return parts.map(trim);
  });
}

export const fromMarkdown = (text: string): JSONContent[] =>
  lift(md().parse(text.replace(/^---\n[\s\S]*?\n---\n/, "")).content ?? []);

// a file whose first line is a heading is named by it
export function openMarkdown(text: string): { title: string | null; blocks: JSONContent[] } {
  const blocks = fromMarkdown(text);
  const first = blocks[0];
  const named = first?.type === "heading" && first.attrs?.level === 1;
  const title = named ? (first.content ?? []).map((c) => c.text ?? "").join("") : null;
  return { title, blocks: named ? blocks.slice(1) : blocks };
}
