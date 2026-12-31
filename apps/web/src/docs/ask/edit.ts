import type { DocEdit } from "@arture/ai-client/doc";
import type { Editor, JSONContent } from "@tiptap/core";
import { Node } from "@tiptap/pm/model";
import { TextSelection, type Transaction } from "@tiptap/pm/state";
import { fromMarkdown } from "../convert/markdown";
import { hitsIn } from "../edit/find";
import { undoStep } from "../edit/replace";
import { photoOf } from "./photo";
import type { Places } from "./places";

type Made = { ok: true; spots: { from: number; to: number }[] } | { ok: false; error: string };
type Edit<K extends DocEdit["do"]> = Extract<DocEdit, { do: K }>;

class Mistake extends Error {}
const wrong = (error: string): never => {
  throw new Mistake(error);
};
const right = <T>(v: T | string): T => (typeof v === "string" ? wrong(v) : v);

// one batch: its edits name blocks as they were before it, so every place is carried along
class Batch {
  readonly tr: Transaction;
  // what was written, to be shown and told
  private spots: { from: number; to: number; step: number }[] = [];
  constructor(
    private editor: Editor,
    private places: Places,
  ) {
    this.tr = editor.state.tr;
  }

  private nodes(blocks: JSONContent[]) {
    try {
      const all = blocks.map((b) => Node.fromJSON(this.editor.schema, b));
      for (const n of all) n.check();
      return all.length ? all : wrong("there are no blocks in the text");
    } catch (e) {
      if (e instanceof Mistake) throw e;
      return wrong("the text is not Markdown this page can hold");
    }
  }
  private put(from: number, to: number, nodes: Node[]) {
    this.tr.replaceWith(from, to, nodes);
    const size = nodes.reduce((all, n) => all + n.nodeSize, 0);
    this.spots.push({ from, to: from + size, step: this.tr.steps.length });
  }
  // a later insert at the same place goes under an earlier one
  private under(after: number) {
    return this.tr.mapping.map(right(this.places.under(after)), 1);
  }
  private run({ from, to }: { from: number; to?: number | undefined }) {
    const spot = right(this.places.run(from, to));
    const [a, b] = [this.tr.mapping.map(spot.from, 1), this.tr.mapping.map(spot.to, -1)];
    return a < b ? { from: a, to: b } : wrong(`block ${from} is changed twice in this batch`);
  }

  insert({ after, text }: Edit<"insert">) {
    const at = this.under(after);
    this.put(at, at, this.nodes(fromMarkdown(text)));
  }
  photo(after: number, block: JSONContent) {
    const at = this.under(after);
    this.put(at, at, this.nodes([block]));
  }
  replace(e: Edit<"replace">) {
    const { from, to } = this.run(e);
    this.put(from, to, this.nodes(fromMarkdown(e.text)));
  }
  remove(e: Edit<"remove">) {
    const { from, to } = this.run(e);
    this.tr.delete(from, to);
  }
  move(e: Edit<"move">) {
    const { from, to } = this.run(e);
    const at = this.under(e.after);
    if (at > from && at < to) return wrong("blocks cannot go in between themselves");
    const nodes = [...this.tr.doc.slice(from, to).content.content];
    this.tr.delete(from, to);
    const there = at >= to ? at - (to - from) : at;
    this.put(there, there, nodes);
  }
  words(e: Edit<"words">) {
    const { from } = this.run(e);
    const block = this.tr.doc.nodeAt(from)!;
    // the block alone, so a hit counts from its start
    const [hit] = hitsIn(this.editor.schema.nodes.doc!.create(null, block), e.find);
    if (!hit) return wrong(`block ${e.from} does not say ${JSON.stringify(e.find)}`);
    const [a, b] = [from + hit.from, from + hit.to];
    if (e.with) this.tr.insertText(e.with, a, b);
    else this.tr.delete(a, b);
    this.spots.push({ from: a, to: a + e.with.length, step: this.tr.steps.length });
  }

  finish() {
    const { tr, editor } = this;
    const { paragraph } = editor.schema.nodes;
    // there is always a line to go on writing
    if (!tr.doc.lastChild?.isTextblock) tr.insert(tr.doc.content.size, paragraph!.create());
    const spots = this.spots.map(({ from, to, step }) => {
      const later = tr.mapping.slice(step);
      return { from: later.map(from, 1), to: later.map(to, -1) };
    });
    const [first] = spots;
    if (first) tr.setSelection(TextSelection.near(tr.doc.resolve(first.from)));
    undoStep(editor.state);
    editor.view.dispatch(tr);
    undoStep(editor.state);
    this.places.take();
    return spots;
  }
}

// runs all edits of a batch in one step, or none of them
export async function applyEdits(
  editor: Editor,
  places: Places,
  edits: readonly DocEdit[],
): Promise<Made> {
  // fetched first: nothing may come in between the edits
  const photos = await Promise.all(
    edits.map((e) => (e.do === "photo" ? photoOf(e.search, e.caption) : null)),
  );
  const batch = new Batch(editor, places);
  try {
    edits.forEach((e, i) => {
      if (e.do === "photo") batch.photo(e.after, right(photos[i]!));
      else if (e.do === "insert") batch.insert(e);
      else if (e.do === "replace") batch.replace(e);
      else if (e.do === "remove") batch.remove(e);
      else if (e.do === "move") batch.move(e);
      else batch.words(e);
    });
    return { ok: true, spots: batch.finish() };
  } catch (e) {
    if (e instanceof Mistake) return { ok: false, error: e.message };
    throw e;
  }
}
