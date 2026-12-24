import type { DocStore, Engine } from "@arture/engine";
import type { NodeOf } from "@arture/schema";
import { images } from "@/lib/images";
import type { Out } from "./files";
import { pack } from "./pptx-parts";
import { browserTools, type Tools } from "./pptx-pictures";
import { emu } from "./pptx-shape";
import { slideXml } from "./pptx-slide";

// a slide is 1 to 56 inches on a side, a page pixel 1/96 inch
const [LEAST, MOST] = [96, 5376];

// the typeface of the largest words, and the one most of the words are in
function typefaces(store: DocStore, pages: NodeOf<"page">[]): [string, string] {
  const used = new Map<string, number>();
  let [big, size] = ["Arial", 0];
  for (const id of pages.flatMap((p) => store.descendants(p.id))) {
    const n = store.get(id)!;
    for (const r of n.type === "text" ? n.runs : []) {
      used.set(r.font, (used.get(r.font) ?? 0) + r.text.length);
      if (r.size > size) [big, size] = [r.font, r.size];
    }
  }
  return [big, [...used].sort((a, b) => b[1] - a[1])[0]?.[0] ?? big];
}

// every page as a slide of the first one's shape; a page of another shape is fitted into it
export async function pptxFile(store: DocStore, pageIds: string[], title: string, tools: Tools) {
  const pages = pageIds.map((id) => store.get(id) as NodeOf<"page">);
  const { w, h } = pages[0]!;
  const k = Math.min(MOST / Math.max(w, h), Math.max(1, LEAST / Math.min(w, h)));
  const slides = [];
  for (const page of pages) {
    const fit = Math.min(w / page.w, h / page.h);
    const at = { x: (w / fit - page.w) / 2, y: (h / fit - page.h) / 2 };
    const { xml, pictures } = await slideXml(store, page, tools, k * fit, at);
    const notes = "notes" in page && typeof page.notes === "string" ? page.notes.trim() : "";
    slides.push({ xml, pictures, notes });
  }
  return pack(slides, { title, w: emu(w, k), h: emu(h, k), fonts: typefaces(store, pages) });
}

export async function pptxPages(engine: Engine, pageIds: string[], name: string): Promise<Out> {
  await images.ready(engine);
  const bytes = await pptxFile(engine.store, pageIds, name, browserTools(engine.store));
  const type = "application/vnd.openxmlformats-officedocument.presentationml.presentation";
  return { name: `${name}.pptx`, blob: new Blob([bytes as BlobPart], { type }) };
}
