import { IndexeddbPersistence } from "y-indexeddb";
import * as Y from "yjs";
import { localDocs } from "./local-docs";

// copies the stored yjs state into a new on-device document
export async function duplicateDoc(id: string) {
  const src = localDocs.get(id);
  if (!src) return { ok: false as const, error: "Design not found" };
  const from = new Y.Doc();
  const a = new IndexeddbPersistence(`arture:doc:${id}`, from);
  await a.whenSynced;
  const copy = localDocs.create(src.w, src.h, `${src.title} copy`);
  const to = new Y.Doc();
  Y.applyUpdate(to, Y.encodeStateAsUpdate(from));
  const b = new IndexeddbPersistence(`arture:doc:${copy.id}`, to);
  await b.whenSynced;
  const thumb = localDocs.thumb(id);
  if (thumb) localDocs.setThumb(copy.id, thumb);
  await Promise.all([a.destroy(), b.destroy()]);
  return { ok: true as const, doc: copy };
}
