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
  const own = { title, w: src.w, h: src.h };
  const copy =
    src.kind === "video"
      ? localDocs.createVideo(own)
      : src.kind === "sheet"
        ? localDocs.createSheet(own)
        : src.kind
          ? localDocs.createDoc({ title, parent: src.parent })
          : localDocs.create(src.w, src.h, title);
  if (!src.blank) localDocs.update(copy.id, { blank: undefined });
  const to = new Y.Doc();
  Y.applyUpdate(to, Y.encodeStateAsUpdate(from));
  const b = new IndexeddbPersistence(`arture:doc:${copy.id}`, to);
  await b.whenSynced;
  const thumb = localDocs.thumb(id);
  if (thumb) localDocs.setThumb(copy.id, thumb);
  await Promise.all([a.destroy(), b.destroy()]);
  return { ok: true as const, doc: copy };
}
