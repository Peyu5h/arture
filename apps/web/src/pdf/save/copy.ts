import { Engine } from "@arture/engine";
import type { Node } from "@arture/schema";
import { addMarks } from "../every/layer";
import { isNote } from "../note/note";
import type { PageNode, PdfSession } from "../session";

const CLEAR = "#ffffff00";

// what lies over these pages as a design of its own, with nothing behind it. blank pages keep
// their colour, as there is nothing else that has it
export function overlayOf(s: PdfSession, ids: readonly string[]) {
  const over = new Engine();
  over.transact(() => {
    for (const id of ids) {
      const page = s.engine.store.get(id)!;
      const { source: _, ...rest } = page as Node & { source?: unknown };
      over.writeNode(("source" in page ? { ...rest, background: CLEAR } : page) as Node);
      for (const child of s.engine.store.descendants(id)) {
        const n = s.engine.store.get(child)!;
        // a comment of the file, not a drawing on it
        if (!isNote(n)) over.writeNode(n);
      }
      addMarks(over, id, s.every.marks(page as PageNode));
    }
  });
  return over;
}
