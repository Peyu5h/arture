import type { JSONContent } from "@tiptap/core";
import type { EditorState } from "@tiptap/pm/state";
import type { Doc } from "yjs";
import { locate, type Range, seek, tieOf } from "../comments/anchor";
import { type Thread, threadsIn } from "../comments/store";

export type Noted = { thread: Thread; at: Range };
// a piece of text at which comments begin and after which they end
export type Piece = JSONContent & { begins?: number[]; ends?: number[] };

// open comments whose words are still there
export function notedIn(state: EditorState, ydoc: Doc): Noted[] {
  const tie = tieOf(state);
  return threadsIn(ydoc).flatMap((thread) => {
    const at = thread.done ? null : (locate(tie, thread) ?? seek(state.doc, thread.quote));
    return at ? [{ thread, at }] : [];
  });
}

// the text parted where a comment begins or ends, so that each end falls between two pieces
export function partAt(node: JSONContent, ranges: readonly Range[]): JSONContent {
  const begun = new Set<number>();
  const walk = (n: JSONContent, pos: number): { out: Piece[]; size: number } => {
    if (n.text === undefined) {
      if (!n.content) return { out: [n], size: LEAVES.has(n.type ?? "") ? 1 : 2 };
      let at = pos + 1;
      const content = n.content.flatMap((c) => {
        const { out, size } = walk(c, at);
        at += size;
        return out;
      });
      return { out: [{ ...n, content }], size: at - pos + 1 };
    }
    const end = pos + n.text.length;
    const cuts = ranges.flatMap((r) => [r.from, r.to]).filter((c) => c > pos && c < end);
    const edges = [...new Set([pos, ...cuts, end])].sort((a, b) => a - b);
    const out = edges.slice(0, -1).map((from, i): Piece => {
      const to = edges[i + 1]!;
      const begins: number[] = [];
      const ends: number[] = [];
      ranges.forEach((r, id) => {
        if (r.from < to && r.to > from && !begun.has(id)) {
          begun.add(id);
          begins.push(id);
        }
        if (r.to === to) ends.push(id);
      });
      return {
        ...n,
        text: n.text!.slice(from - pos, to - pos),
        ...(begins.length && { begins }),
        ...(ends.length && { ends }),
      };
    });
    return { out, size: n.text.length };
  };
  // the document itself has no opening of its own
  return walk(node, -1).out[0]!;
}

const LEAVES = new Set([
  "hardBreak",
  "horizontalRule",
  "design",
  "pageLink",
  "contents",
  "equation",
  "formula",
]);
