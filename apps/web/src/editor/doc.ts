import { applyOps, Engine } from "@arture/engine";
import type { drawing, Template } from "@arture/templates";
import { IndexeddbPersistence } from "y-indexeddb";
import * as Y from "yjs";
import { localRef } from "@/lib/blobs";
import { ensureFont, ensureScripts } from "@/lib/font-catalogue";
import { usedFonts } from "./used-fonts";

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
  await persistence.whenSynced;
  const engine = new Engine(ydoc);
  // all the templates are one download, so only a design that starts from one waits for them
  const lib =
    seed.template && !engine.store.pages().length ? await import("@arture/templates") : null;
  const t = lib?.getTemplate(seed.template ?? "");
  // nothing is waited for between the check for a cancel and the first page
  const first = t && { t, draw: await lib!.drawing(t) };
  if (signal?.aborted) {
    void persistence.destroy();
    ydoc.destroy();
    throw signal.reason;
  }
  const pageId = engine.store.pages()[0]?.id ?? firstPage(engine, seed, first);
  engine.history.manager.clear();
  let timer = 0;
  let closed = false;
  // one that did not load is tried again, so text never stays in the wrong typeface
  const fonts = async () => {
    const used = usedFonts(engine).map(ensureFont);
    const ok = await Promise.all([...used, ensureScripts(texts(engine))]);
    if (ok.includes(false)) later(4000);
  };
  const later = (ms: number) => {
    clearTimeout(timer);
    if (!closed) timer = window.setTimeout(fonts, ms);
  };
  await fonts();
  // text from the agent, paste or another tab may bring a family or script not loaded yet
  const offFonts = engine.store.subscribe(() => later(150));
  return {
    engine,
    pageId,
    close: () => {
      closed = true;
      clearTimeout(timer);
      offFonts();
      void persistence.destroy();
      ydoc.destroy();
    },
  };
}

// a fresh doc starts blank or from its template; history is cleared after either
type First = { t: Template; draw: Awaited<ReturnType<typeof drawing>> };
function firstPage(engine: Engine, seed: Seed, first: First | undefined) {
  if (seed.images?.length) return imagePages(engine, seed.images);
  if (!first) return engine.addPage(seed.w, seed.h);
  const { t, draw } = first;
  const pageId = engine.addPage(t.w, t.h, t.background);
  draw(engine, pageId);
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
