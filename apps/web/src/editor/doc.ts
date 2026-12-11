import { applyOps, Engine } from "@arture/engine";
import { getTemplate, templateBatch } from "@arture/templates";
import { IndexeddbPersistence } from "y-indexeddb";
import * as Y from "yjs";
import { localRef } from "@/lib/blobs";
import { loadCanvasFonts } from "@/lib/canvas-fonts";
import { ensureFont, ensureScripts } from "@/lib/font-catalogue";

export interface OpenDoc {
  engine: Engine;
  pageId: string;
  close: () => void;
}

interface Seed {
  w: number;
  h: number;
  template?: string | undefined;
  images?: { sha: string; w: number; h: number }[] | undefined;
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
  await Promise.all([...usedFonts(engine).map(ensureFont), ensureScripts(texts(engine))]);
  // text from the agent, paste or another tab may bring a family or script not loaded yet
  let timer = 0;
  const offFonts = engine.store.subscribe(() => {
    clearTimeout(timer);
    timer = window.setTimeout(() => {
      for (const f of usedFonts(engine)) void ensureFont(f);
      void ensureScripts(texts(engine));
    }, 150);
  });
  return {
    engine,
    pageId,
    close: () => {
      clearTimeout(timer);
      offFonts();
      void persistence.destroy();
      ydoc.destroy();
    },
  };
}

// a fresh doc starts blank or from its template; history is cleared after either
function firstPage(engine: Engine, seed: Seed) {
  if (seed.images?.length) return imagePages(engine, seed.images);
  const t = seed.template ? getTemplate(seed.template) : undefined;
  if (!t) return engine.addPage(seed.w, seed.h);
  const pageId = engine.addPage(t.w, t.h, t.background);
  applyOps(engine, templateBatch(t, pageId));
  return pageId;
}

// an imported image fills a page of its own size, long side capped like the dashboard sizes
function imagePages(engine: Engine, images: NonNullable<Seed["images"]>) {
  const ids = images.map((img) => {
    const k = Math.min(1, 4000 / Math.max(img.w, img.h));
    const w = Math.round(img.w * k);
    const h = Math.round(img.h * k);
    const pageId = engine.addPage(w, h, "#ffffff");
    applyOps(engine, {
      label: "Import",
      ops: [
        {
          op: "create",
          id: "tmp_1",
          type: "image",
          parentId: pageId,
          props: { name: "Image", x: 0, y: 0, w, h, asset: localRef(img.sha), fit: "crop" },
        },
      ],
    });
    return pageId;
  });
  return ids[0]!;
}

function* texts(engine: Engine) {
  for (const n of engine.store.all()) if (n.type === "text") for (const r of n.runs) yield r.text;
}

export function usedFonts(engine: Engine) {
  const out = new Set<string>();
  for (const n of engine.store.all())
    if (n.type === "text") for (const r of n.runs) out.add(r.font);
  return [...out];
}
