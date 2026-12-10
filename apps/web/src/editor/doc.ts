import { applyOps, Engine } from "@arture/engine";
import { getTemplate, templateBatch } from "@arture/templates";
import { IndexeddbPersistence } from "y-indexeddb";
import * as Y from "yjs";
import { loadCanvasFonts } from "@/lib/canvas-fonts";

export interface OpenDoc {
  engine: Engine;
  pageId: string;
  close: () => void;
}

interface Seed {
  w: number;
  h: number;
  template?: string | undefined;
}

// a cancelled open must not seed: a second open of the same doc may already be on its way
export async function openDoc(
  docId: string,
  seed: Seed = { w: 1080, h: 1080 },
  signal?: AbortSignal,
): Promise<OpenDoc> {
  const ydoc = new Y.Doc();
  const persistence = new IndexeddbPersistence(`arture:doc:${docId}`, ydoc);
  await Promise.all([persistence.whenSynced, loadCanvasFonts()]);
  if (signal?.aborted) {
    void persistence.destroy();
    ydoc.destroy();
    throw signal.reason;
  }
  const engine = new Engine(ydoc);
  const pageId = engine.store.pages()[0]?.id ?? firstPage(engine, seed);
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

// a fresh doc starts blank or from its template; history is cleared after either
function firstPage(engine: Engine, seed: Seed) {
  const t = seed.template ? getTemplate(seed.template) : undefined;
  if (!t) return engine.addPage(seed.w, seed.h);
  const pageId = engine.addPage(t.w, t.h, t.background);
  applyOps(engine, templateBatch(t, pageId));
  return pageId;
}
