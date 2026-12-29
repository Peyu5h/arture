import type { Editor } from "@tiptap/core";
import { TextSelection, type Transaction } from "@tiptap/pm/state";
import { DecorationSet } from "@tiptap/pm/view";
import type { Layer } from "../edit/late";
import { undoStep } from "../edit/replace";
import { proposals } from "../edit/slots";
import { changes } from "./diff";
import { drawAnswer, drawChanges, drawDraft, drawGap } from "./draw";
import type { Swap } from "./fit";
import type { Target } from "./target";

export type Proposal = {
  // where the answer was asked for, which can be less than what it takes the place of
  target: Target;
  swap: Swap;
  state: "writing" | "ready" | "stale";
  drawn: DecorationSet;
} | null;

const NAME = "propose";
export const proposalOf = (editor: Editor) => proposals.of(editor.state);

type Given = { target: Target; swap: Swap; state: "writing" | "ready" } | "none";

const moved = <T extends { from: number; to: number }>(tr: Transaction, r: T): T => {
  const from = tr.mapping.map(r.from, 1);
  return { ...r, from, to: Math.max(from, tr.mapping.map(r.to, -1)) };
};

// who answers escape and enter while a suggestion is open
const answers = new WeakMap<Editor, (e: KeyboardEvent) => boolean>();
export function listen(editor: Editor, keys: (e: KeyboardEvent) => boolean) {
  answers.set(editor, keys);
  return () => void answers.delete(editor);
}

const layer = (editor: Editor): Layer<Proposal> => ({
  init: () => null,
  apply(tr, now) {
    const given = tr.getMeta(NAME) as Given | undefined;
    if (given === "none") return null;
    if (given) {
      const { swap } = given;
      const all =
        given.state === "writing"
          ? drawDraft(tr.doc, swap)
          : drawChanges(tr.doc, changes(swap.old, swap.next, swap.from));
      return { ...given, drawn: DecorationSet.create(tr.doc, [...all, drawGap(tr.doc, swap)]) };
    }
    if (!now || !tr.docChanged) return now;
    const swap = moved(tr, now.swap);
    const target = moved(tr, now.target);
    if (now.state !== "stale" && tr.doc.slice(swap.from, swap.to).content.eq(swap.old))
      return { ...now, swap, target, drawn: now.drawn.map(tr.mapping, tr.doc) };
    // the text under it is not what the answer was written for
    const drawn = DecorationSet.create(tr.doc, [...drawAnswer(swap), drawGap(tr.doc, swap)]);
    return { target, swap, state: "stale", drawn };
  },
  draw: (now) => now?.drawn ?? null,
  key: (e) => !!answers.get(editor)?.(e),
});

const send = (editor: Editor, given: Given) =>
  editor.view.dispatch(editor.state.tr.setMeta(NAME, given).setMeta("addToHistory", false));

export function propose(editor: Editor, given: Exclude<Given, "none">) {
  proposals.load(editor, layer(editor));
  send(editor, given);
}

export const drop = (editor: Editor) => proposalOf(editor) && send(editor, "none");

// one step to undo. false when the text has changed since the answer was asked for
export function accept(editor: Editor): boolean {
  const now = proposalOf(editor);
  if (now?.state !== "ready") return false;
  const { from, to, next } = now.swap;
  undoStep(editor.state);
  const tr = editor.state.tr.setMeta(NAME, "none");
  tr.replaceWith(from, to, next);
  const end = from + next.size;
  // there is always a line to go on writing
  if (end === tr.doc.content.size && !tr.doc.lastChild!.isTextblock)
    tr.insert(end, editor.schema.nodes.paragraph!.create());
  tr.setSelection(TextSelection.near(tr.doc.resolve(end), -1));
  editor.view.dispatch(tr.scrollIntoView());
  undoStep(editor.state);
  return true;
}
