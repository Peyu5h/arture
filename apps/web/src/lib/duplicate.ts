import { localDocs } from "./local-docs";

// copies the stored yjs state into a new on-device document
export async function duplicateDoc(id: string) {
  const src = localDocs.get(id);
  if (!src) return { ok: false as const, error: "Design not found" };
  const [Y, { IndexeddbPersistence }] = await Promise.all([import("yjs"), import("y-indexeddb")]);
  const from = new Y.Doc();
  const a = new IndexeddbPersistence(`arture:doc:${id}`, from);
  await a.whenSynced;
  const title = `${src.title} copy`;
  const { w, h, parent } = src;
  const make = {
    video: () => localDocs.createVideo({ w, h, title }),
    photo: () => localDocs.createPhoto({ w, h, title }),
    doc: () => localDocs.createDoc({ title, parent }),
    design: () => localDocs.create(w, h, title),
  };
  const copy = make[src.kind ?? "design"]();
  if (!src.blank) localDocs.update(copy.id, { blank: undefined });
  const to = new Y.Doc();
  Y.applyUpdate(to, Y.encodeStateAsUpdate(from));
  if (src.kind === "photo") {
    const { ownPieces } = await import("@/photo/own-pieces");
    await ownPieces(to, copy.id);
  }
  const b = new IndexeddbPersistence(`arture:doc:${copy.id}`, to);
  await b.whenSynced;
  const thumb = localDocs.thumb(id);
  if (thumb) localDocs.setThumb(copy.id, thumb);
  await Promise.all([a.destroy(), b.destroy()]);
  return { ok: true as const, doc: copy };
}
