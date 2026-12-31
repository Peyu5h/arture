import type { Job, Sheet } from "@arture/pdf/write";
import { download, type Out, safeName } from "@/editor/export/files";
import { pdfPages } from "@/editor/export/pdf";
import { usedFonts } from "@/editor/used-fonts";
import { ensureFont } from "@/lib/font-catalogue";
import { images } from "@/lib/images";
import { localDocs } from "@/lib/local-docs";
import { FONT } from "../every/marks";
import type { PageNode, PdfSession } from "../session";
import { readFile } from "../store";
import { HIDE } from "../tool/shapes";
import { overlayOf } from "./copy";

export type Format = "pdf" | "png" | "jpg";
export type Wish = {
  format: Format;
  // one list for every file that is made
  parts: readonly (readonly string[])[];
  password?: string;
  // form fields become a part of the page
  fixed?: boolean;
};

const DPI = 72;
// sharp in print, and what a page that hides something is turned into
const FINE = 220 / DPI;

const toBlob = (canvas: HTMLCanvasElement, type: "png" | "jpg") =>
  new Promise<Blob>((resolve, reject) =>
    canvas.toBlob(
      (b) => (b ? resolve(b) : reject(new Error("The page is too large for this browser"))),
      type === "png" ? "image/png" : "image/jpeg",
      0.92,
    ),
  );

const pageOf = (s: PdfSession, id: string) => s.engine.store.get(id) as PageNode;
const hides = (s: PdfSession, id: string) =>
  s.engine.store.descendants(id).some((d) => {
    const n = s.engine.store.get(d);
    return n?.role === HIDE && n.visible;
  });

async function filesOf(s: PdfSession, sheets: readonly Sheet[]) {
  const files = new Map<string, Uint8Array>();
  for (const { from } of sheets) {
    if (!from || files.has(from.file)) continue;
    const blob = await readFile(s.id, from.file);
    if (!blob) throw new Error("A file these pages come from is no longer on this device");
    files.set(from.file, new Uint8Array(await blob.arrayBuffer()));
  }
  return files;
}

type Extra = Pick<Job, "password" | "fixed"> & { pictures?: ReadonlyMap<string, Sheet["picture"]> };

// these pages as one file
async function write(s: PdfSession, ids: readonly string[], { pictures, ...extra }: Extra) {
  const name = localDocs.get(s.id)?.title ?? "File";
  // a blank page has a colour of its own, so it is drawn whether or not something is on it
  const plain = (page: PageNode) =>
    page.source && !s.engine.store.childIds(page.id).length && !s.every.marks(page).length;
  const over = [...new Set(ids)].filter((id) => !pictures?.has(id) && !plain(pageOf(s, id)));
  const drawn = over.length ? await pdfPages(overlayOf(s, over), over, name) : null;
  const sheets = ids.map((id): Sheet => {
    const { w, h, source } = pageOf(s, id);
    const picture = pictures?.get(id);
    const at = over.indexOf(id);
    return {
      w,
      h,
      ...(source && { from: source }),
      ...(picture ? { picture } : at >= 0 && { over: at }),
    };
  });
  return s.work.run("write", {
    files: await filesOf(s, sheets),
    sheets,
    title: name,
    values: Object.fromEntries(
      sheets.flatMap(({ from }) => (from ? [[from.file, s.forms.of(from.file)]] : [])),
    ),
    ...(drawn && { drawings: new Uint8Array(await drawn.blob.arrayBuffer()) }),
    ...extra,
  });
}

// these pages as they are seen, one after another
async function* paint(s: PdfSession, ids: readonly string[]) {
  const name = `picture ${crypto.randomUUID()}`;
  const bytes = await write(s, ids, { fixed: true });
  try {
    for (const [i, id] of ids.entries()) {
      const page = await s.reader.page(name, i, async () => bytes);
      yield { id, canvas: (await s.sheets.paint(page, 0, FINE)).canvas };
    }
  } finally {
    s.reader.drop(name);
  }
}

async function pdfOf(s: PdfSession, ids: readonly string[], wish: Wish) {
  const hiding = [...new Set(ids)].filter((id) => hides(s, id));
  const pictures = new Map<string, Sheet["picture"]>();
  if (hiding.length)
    for await (const { id, canvas } of paint(s, hiding)) {
      const blob = await toBlob(canvas, "jpg");
      pictures.set(id, { bytes: new Uint8Array(await blob.arrayBuffer()), type: "jpg" });
    }
  const { password, fixed } = wish;
  const extra = { ...(password && { password }), ...(fixed && { fixed }) };
  const bytes = await write(s, ids, { pictures, ...extra });
  return new Blob([bytes as BlobPart], { type: "application/pdf" });
}

export async function save(s: PdfSession, wish: Wish) {
  const name = safeName(localDocs.get(s.id)?.title ?? "file");
  await Promise.all([FONT, ...usedFonts(s.engine)].map(ensureFont));
  await images.ready(s.engine);
  const files: Out[] = [];
  if (wish.format === "pdf")
    for (const [i, ids] of wish.parts.entries()) {
      const n = wish.parts.length > 1 ? `${name}-${i + 1}` : name;
      files.push({ name: `${n}.pdf`, blob: await pdfOf(s, ids, wish) });
    }
  else {
    const ids = wish.parts.flat();
    const all = s.pages.map((p) => p.id);
    for await (const { id, canvas } of paint(s, ids)) {
      const n = ids.length > 1 ? `${name}-${all.indexOf(id) + 1}` : name;
      files.push({ name: `${n}.${wish.format}`, blob: await toBlob(canvas, wish.format) });
    }
  }
  return download(files, name);
}
