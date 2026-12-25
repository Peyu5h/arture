import { isOurs, LOOKS, type PieceBrief, sizeOf } from "@arture/ai-client/piece";
import type { Engine } from "@arture/engine";

// the page takes the shape of the piece, and the ground of a picked look, before anyone draws.
// a size somebody chose stays; it is not an edit, so undo skips it
export function shapePage(engine: Engine, pageId: string, text: string, p: PieceBrief) {
  const page = engine.store.get(pageId);
  if (page?.type !== "page") return;
  // a page added after another one starts in its shape
  const like = engine.store
    .pages()
    .some((o) => o.id !== pageId && o.w === page.w && o.h === page.h);
  const free = isOurs(page) && (like || (page.w === 1080 && page.h === 1080));
  const ground = LOOKS[p.kind].find((l) => l.id === p.look)?.colours[0];
  const props = {
    ...(free && sizeOf(p.kind, text)),
    ...(ground && { background: ground }),
  };
  if (Object.keys(props).length)
    engine.transact(() => engine.patchNode(pageId, props), "migration");
}
