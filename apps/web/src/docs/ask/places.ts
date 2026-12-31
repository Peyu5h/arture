import type { Editor } from "@tiptap/core";
import type { Transaction } from "@tiptap/pm/state";

type Spot = { from: number; to: number };

// where the numbered blocks of the page are, while people go on writing in it. the numbers are
// those the agent was last told
export class Places {
  private at: (Spot & { gone: boolean })[] = [];

  constructor(private editor: Editor) {
    this.take();
    editor.on("transaction", this.follow);
  }
  take() {
    this.at = [];
    this.editor.state.doc.forEach((n, from) => {
      this.at.push({ from, to: from + n.nodeSize, gone: false });
    });
  }
  private follow = ({ transaction: tr }: { transaction: Transaction }) => {
    if (!tr.docChanged) return;
    this.at = this.at.map((s) => {
      const from = tr.mapping.mapResult(s.from, 1);
      const to = tr.mapping.mapResult(s.to, -1);
      return { from: from.pos, to: to.pos, gone: s.gone || from.pos >= to.pos };
    });
  };
  get count() {
    return this.at.length;
  }
  // a run of blocks, or why there is none
  run(from: number, to = from): Spot | string {
    if (to < from) return `blocks run upwards: ${from} to ${to}`;
    const all = this.at.slice(from - 1, to);
    if (all.length !== to - from + 1 || from < 1)
      return `there is no block ${from > this.count ? from : to}; the page has ${this.count}`;
    const spot = { from: all[0]!.from, to: all.at(-1)!.to };
    const { doc } = this.editor.state;
    const whole = [spot.from, spot.to].every((p) => doc.resolve(p).depth === 0);
    return !whole || all.some((s) => s.gone)
      ? `block ${from} was changed by the person meanwhile; read_doc shows it`
      : spot;
  }
  // under a block, or at the top
  under(after: number): number | string {
    if (!after) return 0;
    const spot = this.run(after);
    return typeof spot === "string" ? spot : spot.to;
  }
  close() {
    this.editor.off("transaction", this.follow);
  }
}
