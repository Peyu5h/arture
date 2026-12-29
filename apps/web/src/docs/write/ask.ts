import { MOST, type WriteAsk } from "@arture/ai-client/write";
import type { JSONContent } from "@tiptap/core";
import type { Node } from "@tiptap/pm/model";
import { toMarkdown } from "../convert/markdown";
import { blocksOf } from "./fit";
import { type Pack, pack } from "./pack";
import type { Target } from "./target";

const BEFORE = 4000;
const AFTER = 2000;
const VISUAL = new Set(["picture", "design"]);

const spoken = (n: JSONContent): JSONContent =>
  n.content ? { ...n, content: n.content.filter((c) => !VISUAL.has(c.type ?? "")).map(spoken) } : n;
const read = (n: Node) => toMarkdown(spoken(n.toJSON())).trim();

// as much of the page around a place as helps to write in its voice
function around(doc: Node, from: number, to: number) {
  let start = from;
  let i = doc.resolve(from).index(0);
  let left = BEFORE;
  let pos = doc.resolve(from).posAtIndex(Math.min(i, doc.childCount), 0);
  while (left > 0) {
    start = Math.min(start, pos);
    const n = i > 0 ? doc.child(--i) : null;
    if (!n) break;
    pos -= n.nodeSize;
    left -= n.content.size;
  }
  let end = to;
  for (let at = doc.resolve(to).index(0); at < doc.childCount && end - to < AFTER; at++)
    end = Math.max(end, doc.resolve(to).posAtIndex(at + 1, 0));
  return {
    before: from > start ? read(doc.cut(start, from)).slice(-BEFORE) : "",
    after: end > to ? read(doc.cut(to, end)).slice(0, AFTER) : "",
  };
}

const headings = (doc: Node) => {
  const all: string[] = [];
  doc.descendants((n) => {
    if (n.type.name === "heading" && n.textContent)
      all.push(`${"#".repeat(n.attrs.level)} ${n.textContent}`.slice(0, 300));
    return !n.isTextblock;
  });
  return all.slice(0, 60);
};

export type Wish = Pick<WriteAsk, "task" | "tone" | "language" | "instruction">;
export type Ready = { ok: true; ask: WriteAsk; pack: Pack; old: JSONContent[] };

// `source` is what is read or changed, `target` where the answer goes; null for new words
export function prepare(
  doc: Node,
  title: string,
  wish: Wish,
  source: Target | null,
  target: Target,
): Ready | { ok: false; error: string } {
  const old = source ? blocksOf(doc, source) : [];
  const packed = pack(old);
  const most = wish.task === "summarise" ? MOST.read : MOST.change;
  if (packed.text.length > most)
    return { ok: false, error: "That is too much text for one go. Select a part of it." };
  if (source && !packed.text.replace(/\[\[keep [^\]]*\]\]/g, "").trim())
    return { ok: false, error: "There are no words here that Arture can work on." };
  const place = source ?? target;
  const { parent } = doc.resolve(target.from);
  return {
    ok: true,
    old,
    pack: packed,
    ask: {
      ...wish,
      text: packed.text,
      title: title.slice(0, 300),
      headings: headings(doc),
      ...around(doc, place.from, place.to),
      inline: target.kind === "words" && parent.isTextblock,
    },
  };
}
