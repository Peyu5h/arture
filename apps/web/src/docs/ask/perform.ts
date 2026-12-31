import { Comment, EditDoc, ReadDoc } from "@arture/ai-client/doc";
import type { Editor } from "@tiptap/core";
import type { Doc } from "yjs";
import type { z } from "zod";
import { localDocs } from "@/lib/local-docs";
import { pin, tieOf } from "../comments/anchor";
import { put } from "../comments/store";
import { hitsIn } from "../edit/find";
import { applyEdits } from "./edit";
import type { Places } from "./places";
import { linesOf } from "./told";

type Page = { id: string; editor: Editor; ydoc: Doc; places: Places };
const fail = (error: string) => ({ ok: false as const, error });

async function edit({ id, editor, places }: Page, q: EditDoc) {
  if (q.title === undefined && !q.edits.length) return fail("the batch is empty");
  const made = q.edits.length ? await applyEdits(editor, places, q.edits) : null;
  if (made && !made.ok) return made;
  if (q.title !== undefined) localDocs.update(id, { title: q.title });
  if (!made) return { ok: true as const };
  const { doc } = editor.state;
  const blocks = made.spots.flatMap(({ from, to }) => {
    const a = doc.resolve(from).index(0) + 1;
    return linesOf(doc, a, Math.max(a, doc.resolve(Math.max(from, to - 1)).index(0) + 1));
  });
  show(editor, made.spots);
  return {
    ok: true as const,
    blocks: doc.childCount,
    // what was written, under its new numbers
    now: [...new Set(blocks)].join("\n").slice(0, 6000),
  };
}

function comment({ editor, ydoc, places }: Page, q: z.infer<typeof Comment>) {
  const at = q.comments.map(({ from, words, text }) => {
    const spot = places.run(from);
    if (typeof spot === "string") return spot;
    const { doc, schema } = editor.state;
    const [hit] = hitsIn(schema.nodes.doc!.create(null, doc.nodeAt(spot.from)!), words);
    return hit
      ? { text, words, from: spot.from + hit.from, to: spot.from + hit.to }
      : `block ${from} does not say ${JSON.stringify(words)}`;
  });
  const lost = at.find((a) => typeof a === "string");
  if (lost) return fail(lost);
  const by = { device: "arture", name: "Arture" };
  ydoc.transact(() => {
    for (const a of at) {
      if (typeof a === "string") continue;
      const notes = [{ id: crypto.randomUUID(), by, at: Date.now(), text: a.text }];
      const tied = pin(tieOf(editor.state), a);
      put(ydoc, {
        ...tied,
        id: crypto.randomUUID(),
        quote: a.words.slice(0, 300),
        done: null,
        notes,
      });
    }
  });
  return { ok: true as const, left: at.length };
}

// runs a tool of the agent on the open page
export async function perform(page: Page, tool: string, input: unknown) {
  const { editor, places } = page;
  if (tool === "read_doc") {
    const q = ReadDoc.safeParse(input);
    if (!q.success) return fail(q.error.message);
    // from here on the numbers are those of the page as it is now
    places.take();
    const { from, to = from } = q.data;
    const { doc } = editor.state;
    return {
      ok: true as const,
      blocks: doc.childCount,
      lines: linesOf(doc, from, to).join("\n").slice(0, 30_000),
    };
  }
  if (tool === "edit_doc") {
    const q = EditDoc.safeParse(input);
    return q.success ? edit(page, q.data) : fail(q.error.message);
  }
  if (tool === "comment") {
    const q = Comment.safeParse(input);
    return q.success ? comment(page, q.data) : fail(q.error.message);
  }
  return fail(`there is no tool "${tool}"`);
}

// goes to what was written and lights it up for a moment
function show(editor: Editor, spots: readonly { from: number; to: number }[]) {
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const { doc } = editor.state;
  const seen = new Set<HTMLElement>();
  for (const { from, to } of spots)
    doc.nodesBetween(from, Math.min(Math.max(from + 1, to), doc.content.size), (_, pos, parent) => {
      const el = parent === doc && editor.view.nodeDOM(pos);
      if (el instanceof HTMLElement) seen.add(el);
      return false;
    });
  const [first] = seen;
  first?.scrollIntoView({ block: "center", behavior: calm ? "auto" : "smooth" });
  const light = "color-mix(in oklch, var(--selection) 22%, transparent)";
  if (!calm)
    for (const el of seen)
      el.animate([{ backgroundColor: light }, { backgroundColor: "transparent" }], 1600);
}
