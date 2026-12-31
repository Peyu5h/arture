import type { Editor } from "@tiptap/core";
import type { Node } from "@tiptap/pm/model";
import { toMarkdown } from "../convert/markdown";
import { survives } from "../write/pack";

// what fits beside a request; of the rest only the headings are named
const MOST = 24_000;
const LONG = 4000;

const NAMES: Record<string, (n: Node) => string> = {
  picture: (n) => `picture: ${n.textContent || n.attrs.alt || "without a caption"}`,
  design: (n) => `design: ${n.attrs.title}`,
};
function written(n: Node): string {
  const name = NAMES[n.type.name];
  if (name) return `(${name(n)})`;
  const json = n.toJSON();
  if (n.type.name !== "horizontalRule" && !survives(json))
    return `(${n.type.name} that Markdown cannot hold, leave it as it is: ${n.textBetween(0, n.content.size, " / ", " ").slice(0, 600)})`;
  const text = toMarkdown({ type: "doc", content: [json] }).trimEnd();
  return text.length > LONG ? `${text.slice(0, LONG)}\n(the rest of this block is longer)` : text;
}

// one block: its number, then its lines
export const lineOf = (n: Node, i: number) => `${i}| ${written(n).split("\n").join("\n | ")}`;
export function linesOf(doc: Node, from: number, to: number) {
  return doc.children.slice(from - 1, to).map((n, i) => lineOf(n, from + i));
}

function chosen({ state: { doc, selection: s } }: Editor) {
  const [a, b] = [doc.resolve(s.from).index(0) + 1, doc.resolve(s.to).index(0) + 1];
  if (s.empty) return `caret in block ${a}`;
  if (a !== b) return `chosen: blocks ${a} to ${b}`;
  const words = doc.textBetween(s.from, s.to, " ").slice(0, 300);
  return words ? `chosen in block ${a}: ${JSON.stringify(words)}` : `chosen: block ${a}`;
}

// the page in numbered lines, for the agent
export function told(editor: Editor, title: string): string {
  const { doc } = editor.state;
  const head = [`title: ${title ? JSON.stringify(title) : "none yet"}`];
  if (!doc.textContent.trim() && doc.childCount < 2)
    return [...head, "the page is empty: insert after 0"].join("\n");
  head.push(`${doc.childCount} blocks, ${chosen(editor)}`);
  const shown: string[] = [];
  let left = MOST;
  for (let i = 0; i < doc.childCount && left > 0; i++) {
    const line = lineOf(doc.child(i), i + 1);
    shown.push(line);
    left -= line.length;
  }
  const more = doc.children
    .slice(shown.length)
    .flatMap((n, i) => (n.type.name === "heading" ? [lineOf(n, shown.length + i + 1)] : []));
  if (shown.length < doc.childCount)
    more.unshift(
      `blocks ${shown.length + 1} to ${doc.childCount} are not shown, read_doc shows them. Their headings:`,
    );
  return [...head, ...shown, ...more].join("\n");
}
