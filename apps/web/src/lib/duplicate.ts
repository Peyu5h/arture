import { type LocalDoc, localDocs } from "./local-docs";

function listed(src: LocalDoc, id: string): LocalDoc {
  const { w, h, parent, blank } = src;
  const title = `${src.title} copy`;
  if (src.kind === "video") localDocs.createVideo({ id, w, h, title });
  else if (src.kind === "photo") localDocs.createPhoto({ id, w, h, title });
  else if (src.kind === "doc") localDocs.createDoc({ id, title, parent });
  else localDocs.ensure(id, w, h, false);
  localDocs.update(id, { title, blank });
  return localDocs.get(id)!;
}

// copies the stored yjs state into a new on-device document
export async function duplicateDoc(id: string) {
  const src = localDocs.get(id);
  if (!src) return { ok: false as const, error: "Design not found" };
  const [Y, { IndexeddbPersistence }] = await Promise.all([import("yjs"), import("y-indexeddb")]);
  const from = new Y.Doc();
  const a = new IndexeddbPersistence(`arture:doc:${id}`, from);
  await a.whenSynced;
  const own = crypto.randomUUID();
  const to = new Y.Doc();
  Y.applyUpdate(to, Y.encodeStateAsUpdate(from));
  if (src.kind === "photo") {
    const { ownPieces } = await import("@/photo/own-pieces");
    await ownPieces(to, own);
  }
  const b = new IndexeddbPersistence(`arture:doc:${own}`, to);
  await b.whenSynced;
  // listed once all of it is there, as it can be opened from then on
  const copy = listed(src, own);
  const thumb = localDocs.thumb(id);
  if (thumb) localDocs.setThumb(copy.id, thumb);
  await Promise.all([a.destroy(), b.destroy()]);
  return { ok: true as const, doc: copy };
}
