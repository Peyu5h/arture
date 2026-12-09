import { Engine } from "@arture/engine";
import { IndexeddbPersistence } from "y-indexeddb";
import * as Y from "yjs";

export interface OpenDoc {
  engine: Engine;
  pageId: string;
  close: () => void;
}

const FONT_URL = "/fonts/Geist-Variable.woff2";

// canvas text needs the family registered under the name the engine writes ("Geist")
async function loadFonts() {
  if ([...document.fonts].some((f) => f.family === "Geist")) return;
  const face = new FontFace("Geist", `url(${FONT_URL})`, { weight: "100 900" });
  document.fonts.add(await face.load());
}

export async function openDoc(docId: string, size = { w: 1080, h: 1080 }): Promise<OpenDoc> {
  const ydoc = new Y.Doc();
  const persistence = new IndexeddbPersistence(`arture:doc:${docId}`, ydoc);
  await Promise.all([persistence.whenSynced, loadFonts().catch(() => undefined)]);
  const engine = new Engine(ydoc);
  const pageId = engine.store.pages()[0]?.id ?? engine.addPage(size.w, size.h);
  engine.history.manager.clear();
  return {
    engine,
    pageId,
    close: () => {
      void persistence.destroy();
      ydoc.destroy();
    },
  };
}
