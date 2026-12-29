import type { Node } from "@tiptap/pm/model";
import type { EditorState } from "@tiptap/pm/state";
import {
  absolutePositionToRelativePosition,
  relativePositionToAbsolutePosition,
  ySyncPluginKey,
} from "@tiptap/y-tiptap";
import * as Y from "yjs";
import { hitsIn } from "../edit/find";

export type Range = { from: number; to: number };
// how the text on the screen and the shared text belong together
type Tie = {
  doc: Y.Doc;
  type: Y.XmlFragment;
  mapping: Parameters<typeof absolutePositionToRelativePosition>[2];
};

export function tieOf(state: EditorState): Tie {
  const { doc, type, binding } = ySyncPluginKey.getState(state)!;
  return { doc, type, mapping: binding.mapping };
}

// from the first letter to the last, or null when nothing is written there
export function snug(doc: Node, { from, to }: Range): Range | null {
  let first = -1;
  let last = -1;
  doc.nodesBetween(from, to, (n, pos) => {
    if (!n.isText) return;
    if (first < 0) first = Math.max(from, pos);
    last = Math.min(to, pos + n.nodeSize);
  });
  if (first < 0 || !doc.textBetween(first, last, " ").trim()) return null;
  return { from: first, to: last };
}

// both ends hold on to a letter inside, so what is typed right beside them stays outside
export function pin({ type, mapping }: Tie, { from, to }: Range) {
  const start = absolutePositionToRelativePosition(from + 1, type, mapping);
  const end = absolutePositionToRelativePosition(to, type, mapping);
  const save = (at: Y.RelativePosition) => new Uint8Array(Y.encodeRelativePosition(at));
  return {
    from: save(new Y.RelativePosition(start.type, start.tname, start.item, 0)),
    to: save(end),
  };
}

// where the words are now. null when all of them are gone
export function locate(tie: Tie, at: { from: Uint8Array; to: Uint8Array }): Range | null {
  const find = (end: Uint8Array) =>
    relativePositionToAbsolutePosition(
      tie.doc,
      tie.type,
      Y.decodeRelativePosition(end),
      tie.mapping,
    );
  const from = find(at.from);
  const to = find(at.to);
  return from === null || to === null || from >= to ? null : { from, to };
}

// a block that was moved is a new one to the shared text. its words are found again by what they
// say, when nothing else on the page says the same
const SURE = 8;
export function seek(doc: Node, quote: string): Range | null {
  if (quote.length < SURE) return null;
  const hits = hitsIn(doc, quote);
  return hits.length === 1 ? hits[0]! : null;
}
