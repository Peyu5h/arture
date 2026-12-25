import { LOOKS, type PieceBrief, pieceOf, sizeOf } from "@arture/ai-client/piece";
import type { Engine } from "@arture/engine";

// the page takes the shape of the piece, and the ground of a picked look, before anyone draws.
// a size somebody chose stays; it is not an edit, so undo skips it
export function shapePage(engine: Engine, pageId: string, text: string, p: PieceBrief) {
  const page = engine.store.get(pageId);
  if (page?.type !== "page") return;
  const plain = page.w === 1080 && page.h === 1080;
  const ground = LOOKS[p.kind].find((l) => l.id === p.look)?.colours[0];
  const props = { ...(plain && sizeOf(p.kind, text)), ...(ground && { background: ground }) };
  if (Object.keys(props).length)
    engine.transact(() => engine.patchNode(pageId, props), "migration");
}

// what is known about the piece a request on an empty page is for
export function beginPiece(engine: Engine, pageId: string, text: string, given?: PieceBrief) {
  const kind = given?.kind ?? pieceOf(text);
  if (!kind) return undefined;
  const piece = given ?? { kind };
  shapePage(engine, pageId, text, piece);
  return piece;
}
