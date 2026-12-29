import { DOMSerializer, type Fragment, type Node } from "@tiptap/pm/model";
import { Decoration } from "@tiptap/pm/view";
import { svg } from "../nodes/icons";
import { pictureUrl } from "../pictures";
import type { Change } from "./diff";
import type { Swap } from "./fit";

const wrap = (el: Element, name: string) => {
  const box = document.createElement("div");
  box.className = name;
  el.replaceWith(box);
  box.append(el);
  return box;
};

// the frames that the editor's own views put around a block
function dress(root: HTMLElement) {
  for (const el of root.querySelectorAll("pre")) wrap(el, "doc-code");
  for (const el of root.querySelectorAll("table")) wrap(el, "tableWrapper");
  for (const el of root.querySelectorAll<HTMLElement>("[data-callout]")) {
    const inner = document.createElement("div");
    const mark = document.createElement("span");
    inner.append(...el.childNodes);
    mark.className = "doc-new-mark";
    mark.innerHTML = svg(el.dataset.callout as "note");
    el.append(mark, inner);
  }
  for (const el of root.querySelectorAll<HTMLInputElement>("input")) el.disabled = true;
  for (const el of root.querySelectorAll("img")) {
    const src = el.getAttribute("src") ?? "";
    el.removeAttribute("src");
    void pictureUrl(src, el.dataset.url).then((at) => at && el.setAttribute("src", at));
  }
}

function block(node: Node) {
  const root = document.createElement("div");
  root.append(DOMSerializer.fromSchema(node.type.schema).serializeNode(node));
  dress(root);
  const el = root.firstElementChild as HTMLElement;
  el.classList.add("doc-new");
  el.contentEditable = "false";
  return el;
}

function words(content: Fragment) {
  const el = document.createElement("ins");
  const { schema } = content.firstChild!.type;
  el.append(DOMSerializer.fromSchema(schema).serializeFragment(content));
  el.className = "doc-new";
  el.contentEditable = "false";
  return el;
}

const add = (at: number, content: Fragment): Decoration[] => {
  const spec = { side: 1, ignoreSelection: true };
  return content.firstChild?.isInline
    ? [Decoration.widget(at, () => words(content), spec)]
    : content.content.map((n) => Decoration.widget(at, () => block(n), spec));
};

function mark(doc: Node, from: number, to: number, name: string): Decoration[] {
  const $from = doc.resolve(from);
  if ($from.parent.isTextblock)
    return [Decoration.inline(from, to, { nodeName: "del", class: name })];
  const out: Decoration[] = [];
  $from.parent.forEach((n, offset) => {
    const at = $from.start() + offset;
    if (at >= from && at < to && (n.content.size || n.isAtom))
      out.push(Decoration.node(at, at + n.nodeSize, { class: name }));
  });
  return out;
}

export const drawChanges = (doc: Node, all: Change[]) =>
  all.flatMap((c) =>
    c.kind === "cut" ? mark(doc, c.from, c.to, "doc-was") : add(c.at, c.content),
  );

// while it is written it stands under the old text; what exactly differs shows when it is whole
export const drawDraft = (doc: Node, { from, to, next }: Swap) => [
  ...(to > from ? mark(doc, from, to, "doc-fading") : []),
  ...add(to, next),
];

export const drawAnswer = ({ to, next }: Swap) => add(to, next);

// room below the block for the bar that answers it, so it covers nothing
export function drawGap(doc: Node, { to }: Swap) {
  const $to = doc.resolve(to);
  const gap = () => {
    const el = document.createElement("div");
    el.className = "doc-gap";
    el.contentEditable = "false";
    return el;
  };
  return Decoration.widget($to.depth ? $to.after(1) : to, gap, { side: 2, ignoreSelection: true });
}
