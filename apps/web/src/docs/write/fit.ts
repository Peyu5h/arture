import type { JSONContent } from "@tiptap/core";
import { Fragment, Node } from "@tiptap/pm/model";
import { isItem, isList } from "../edit/block-ops";
import type { Target } from "./target";

// new content for a stretch of the page, in the form that its place can hold
export type Swap = { from: number; to: number; old: Fragment; next: Fragment };
export type Fit = { ok: true; swap: Swap } | { ok: false; error: string };

const contentOf = (doc: Node, from: number, to: number) => doc.slice(from, to).content;

export function blocksOf(doc: Node, t: Target): JSONContent[] {
  const inside = contentOf(doc, t.from, t.to).toJSON() as JSONContent[] | null;
  if (!inside) return [];
  if (t.kind === "blocks") return inside;
  if (t.kind === "words") return [{ type: "paragraph", content: inside }];
  const list = doc.resolve(t.from).parent;
  const start = (list.attrs.start ?? 1) + doc.resolve(t.from).index();
  const attrs = list.type.name === "orderedList" ? { ...list.attrs, start } : list.attrs;
  return [{ type: list.type.name, attrs, content: inside }];
}

// the words of a few short lines, in one
function oneLine(nodes: Node[]): Fragment | null {
  let all = Fragment.empty;
  for (const n of nodes) {
    if (!n.isTextblock || n.type.spec.code) return null;
    if (all.size) all = all.append(Fragment.from(n.type.schema.text(" ")));
    all = all.append(n.content);
  }
  return all;
}

export function fitIn(doc: Node, t: Target, answer: JSONContent[]): Fit {
  const { schema } = doc.type;
  const wrong = (error: string): Fit => ({ ok: false, error });
  const unread = "Arture's answer could not be read. Try again.";
  let nodes: Node[];
  try {
    nodes = answer.map((n) => Node.fromJSON(schema, n));
    for (const n of nodes) n.check();
  } catch {
    return wrong(unread);
  }
  if (!nodes.length) return wrong(unread);
  const swap = (from: number, to: number, next: Fragment): Fit => {
    const $from = doc.resolve(from);
    const end = doc.resolve(to).index();
    const fits = $from.parent.isTextblock || $from.parent.canReplace($from.index(), end, next);
    return fits
      ? { ok: true, swap: { from, to, old: contentOf(doc, from, to), next } }
      : wrong(unread);
  };
  const $from = doc.resolve(t.from);
  if (t.kind === "words") {
    const line = oneLine(nodes);
    return line
      ? swap(t.from, t.to, line)
      : wrong("The answer does not fit in the middle of a line. Select the whole block instead.");
  }
  if (t.kind === "blocks") return swap(t.from, t.to, Fragment.from(nodes));

  const list = $from.parent;
  const item = list.type.contentMatch.defaultType!;
  const plain = (n: Node) => n.type.name === "paragraph";
  if (nodes.every((n) => isList(n) || plain(n))) {
    const items = nodes.flatMap((n) =>
      isList(n) ? [...n.content.content] : [item.create(null, n)],
    );
    const own = items.map((i) => (i.type === item ? i : item.create(null, i.content)));
    return swap(t.from, t.to, Fragment.from(own));
  }
  // something that is no list parts the list around it
  const first = $from.index();
  const last = doc.resolve(t.to).index();
  const before = list.children.slice(0, first);
  const after = list.children.slice(last);
  const at = $from.before();
  const outer = doc.resolve(at).parent;
  if (isItem(outer)) return wrong("The answer does not fit in this list. Select the whole list.");
  return swap(
    at,
    at + list.nodeSize,
    Fragment.from([
      ...(before.length ? [list.copy(Fragment.from(before))] : []),
      ...nodes,
      ...(after.length ? [list.copy(Fragment.from(after))] : []),
    ]),
  );
}
