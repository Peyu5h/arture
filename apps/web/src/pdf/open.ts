import { Engine } from "@arture/engine";
import { IndexeddbPersistence } from "y-indexeddb";
import * as Y from "yjs";
import { usedFonts } from "@/editor/used-fonts";
import { ensureFont, ensureScripts } from "@/lib/font-catalogue";
import { images } from "@/lib/images";
import { PICTURE } from "./bring";
import { FONT } from "./every/marks";
import { bringFonts } from "./fonts";
import { PdfSession } from "./session";
import { readFile } from "./store";

function readyFonts(engine: Engine) {
  const words = [...engine.store.all()].flatMap((n) => (n.type === "text" ? n.runs : []));
  void Promise.all([
    ...[FONT, ...usedFonts(engine)].map(ensureFont),
    ensureScripts(words.map((r) => r.text)),
  ]);
}

export async function openPdf(id: string, off: AbortSignal) {
  const ydoc = new Y.Doc();
  const store = new IndexeddbPersistence(`arture:doc:${id}`, ydoc);
  await store.whenSynced;
  await bringFonts(id, ydoc);
  if (off.aborted) {
    void store.destroy();
    ydoc.destroy();
    return null;
  }
  const engine = new Engine(ydoc);
  const session = new PdfSession(id, engine);
  const stopPictures = images.from(PICTURE, (name) => readFile(id, name));
  readyFonts(engine);
  let timer = 0;
  const offFonts = engine.store.subscribe(() => {
    clearTimeout(timer);
    timer = window.setTimeout(() => readyFonts(engine), 150);
  });
  const close = () => {
    clearTimeout(timer);
    offFonts();
    stopPictures();
    session.close();
    void store.destroy();
    ydoc.destroy();
  };
  return { session, close };
}
