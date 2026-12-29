import type { Node, ResolvedPos } from "@tiptap/pm/model";
import { type EditorState, NodeSelection } from "@tiptap/pm/state";
import { isItem, isList } from "../edit/block-ops";

// a stretch of the page that an answer takes the place of: words inside one line, items of one
// list, or whole blocks. from and to are the same where it only adds something
export type Target = { kind: "words" | "items" | "blocks"; from: number; to: number };

const HOLDS = new Set(["doc", "callout", "blockquote"]);

// a line that holds nothing but itself: its item, or the block it is
function lineOf($p: ResolvedPos): Target {
  const at = (kind: Target["kind"], d: number) => ({ kind, from: $p.before(d), to: $p.after(d) });
  const d = $p.depth;
  const around = $p.node(d - 1);
  if (HOLDS.has(around.type.name) && $p.parent.type.name !== "picture") return at("blocks", d);
  if (isItem(around) && around.childCount === 1) return at("items", d - 1);
  return { kind: "words", from: $p.start(), to: $p.end() };
}

// what the person means to change: the words they selected, or the line they are in
export function chosen({ selection, doc }: EditorState): Target | null {
  const { $from, $to } = selection;
  if (selection instanceof NodeSelection && selection.node.isBlock)
    return selection.node.textContent && HOLDS.has($from.parent.type.name)
      ? { kind: "blocks", from: selection.from, to: selection.to }
      : null;
  if ($from.sameParent($to) && $from.parent.isTextblock) {
    const line = $from.parent;
    if (!line.content.size) return null;
    if (line.type.spec.code) return { kind: "blocks", from: $from.before(), to: $from.after() };
    if (selection.empty) return lineOf($from);
    const text = doc.textBetween($from.pos, $to.pos, "\uFFFC", "\uFFFC");
    const from = $from.pos + text.length - text.trimStart().length;
    const to = $to.pos - (text.length - text.trimEnd().length);
    if (from >= to) return null;
    if (from === $from.start() && to === $from.end()) return lineOf($from);
    return { kind: "words", from, to };
  }
  const range = $from.blockRange($to, (n) => HOLDS.has(n.type.name) || isList(n));
  if (!range) return null;
  const { start: from, end: to } = range;
  return { kind: isList(range.parent) ? "items" : "blocks", from, to };
}

// right below what was read
export function below(doc: Node, { to }: Target): Target {
  const $to = doc.resolve(to);
  let d = $to.depth;
  while (d && !HOLDS.has($to.node(d).type.name)) d--;
  const at = d === $to.depth ? to : $to.after(d + 1);
  return { kind: "blocks", from: at, to: at };
}

// where new words go: an empty line gives way to them, a line with words takes them in
export function here({ selection, doc }: EditorState): Target {
  if (!doc.textContent && doc.children.every((n) => n.type.name === "paragraph"))
    return { kind: "blocks", from: 0, to: doc.content.size };
  const { $from } = selection;
  const line = $from.parent;
  if (!line.isTextblock || line.type.spec.code)
    return below(doc, { kind: "blocks", from: selection.from, to: selection.to });
  if (!line.content.size) return lineOf($from);
  return { kind: "words", from: $from.pos, to: $from.pos };
}
