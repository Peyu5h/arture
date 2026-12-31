import { EditPdf, LookPdf, type PdfStep, ReadPdf } from "@arture/ai-client/pdf";
import { ensureFont } from "@/lib/font-catalogue";
import type { PageNode, PdfSession } from "../session";
import { showPage } from "../view";
import { prepared } from "./edit";
import { findLines, numberOf, readPages } from "./read";
import { view } from "./view";
import { pageOf } from "./where";

const fail = (error: string) => ({ ok: false as const, error });

const fontsIn = (edits: readonly PdfStep[]) => [
  ...new Set(edits.flatMap((q) => ("font" in q && q.font ? [q.font] : []))),
];

// all of them as one step back, or none
async function edit(s: PdfSession, { edits }: EditPdf) {
  // a line that is being written is finished first
  s.use("select");
  await Promise.all(fontsIn(edits).map(ensureFont));
  const batch = await prepared(s, edits);
  const { manager } = s.engine.history;
  const top = manager.undoStack.at(-1);
  let failed: unknown;
  s.engine.transact(() => {
    try {
      batch.run();
    } catch (e) {
      failed = e;
    }
  });
  if (failed) {
    if (manager.undoStack.at(-1) !== top) {
      manager.undo();
      manager.clear(false, true);
    }
    throw failed;
  }
  const page = s.pages.find((p) => batch.touched.has(p.id)) ?? s.page;
  if (!page) return { ok: true as const };
  if (s.vp && page.id !== s.vp.pageId) showPage(s.vp, page.id);
  const changed = s.pages.filter((p) => batch.touched.has(p.id)).map((p) => numberOf(s, p.id));
  return {
    ok: true as const,
    pages: s.pages.length,
    changed,
    seen: numberOf(s, page.id),
    image: await view(s, page as PageNode),
  };
}

// runs a tool of the agent on the open file
export async function perform(s: PdfSession, tool: string, input: unknown) {
  if (s.busy) return fail(`the person is waiting for something else: ${s.busy}`);
  if (s.empty) return fail("there are no pages yet");
  try {
    if (tool === "read") {
      const { pages, find } = ReadPdf.parse(input);
      if (find) return { ok: true as const, text: await findLines(s, find) };
      const all = pages ? pages.map((n) => pageOf(s.pages, n)) : s.pages;
      return { ok: true as const, text: await readPages(s, all) };
    }
    if (tool === "look") {
      const { page } = LookPdf.parse(input);
      return { ok: true as const, page, image: await view(s, pageOf(s.pages, page)) };
    }
    if (tool === "edit_pdf") return await edit(s, EditPdf.parse(input));
  } catch (e) {
    return fail(e instanceof Error ? e.message : String(e));
  }
  return fail(`there is no tool "${tool}"`);
}
