import type { Job, Sheet, Words } from "@arture/pdf/write";
import { download, type Out, safeName } from "@/editor/export/files";
import { pdfPages } from "@/editor/export/pdf";
import { usedFonts } from "@/editor/used-fonts";
import { ensureFont } from "@/lib/font-catalogue";
import { images } from "@/lib/images";
import { localDocs } from "@/lib/local-docs";
import { FONT } from "../every/marks";
import { commentsOn, isNote } from "../note/note";
import type { PageNode, PdfSession } from "../session";
import { readFile } from "../store";
import { overlayOf } from "./copy";
import { boxesOver, wordsLeft, wordsRead } from "./words";

export type Format = "pdf" | "png" | "jpg" | "docx" | "txt";
export type Wish = {
  format: Format;
  // one list for every file that is made
  parts: readonly (readonly string[])[];
  password?: string;
  // form fields become a part of the page
  fixed?: boolean;
  // pictures are packed anew, for a file that is easy to send
  light?: boolean;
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

type Flat = Pick<Sheet, "picture" | "words">;
type Extra = Pick<Job, "password" | "fixed"> & {
  light?: boolean;
  // notes go along as comments; a picture has none
  notes?: boolean;
  flat?: ReadonlyMap<string, Flat>;
  // words of scans, by page
  read?: ReadonlyMap<string, Words[]>;
};

// these pages as one file
async function write(
  s: PdfSession,
  ids: readonly string[],
  { flat, read, notes, ...extra }: Extra,
) {
  const name = localDocs.get(s.id)?.title ?? "File";
  const { store } = s.engine;
  const drawnOn = (id: string) => store.childIds(id).some((c) => !isNote(store.get(c)));
  // a blank page has a colour of its own, so it is drawn whether or not something is on it
  const plain = (page: PageNode) => page.source && !drawnOn(page.id) && !s.every.marks(page).length;
  const over = [...new Set(ids)].filter((id) => !flat?.has(id) && !plain(pageOf(s, id)));
  const drawn = over.length ? await pdfPages(overlayOf(s, over), over, name) : null;
  const sheets = ids.map((id): Sheet => {
    const { w, h, source } = pageOf(s, id);
    const at = over.indexOf(id);
    return {
      w,
      h,
      ...(source && { from: source }),
      ...(notes && { comments: commentsOn(s, id) }),
      ...(read?.get(id)?.length && { words: read.get(id)! }),
      ...(flat?.get(id) ?? (at >= 0 && { over: at })),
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
      yield { id, canvas: (await s.sheets.paint(page, { turn: 0 }, FINE)).canvas };
    }
  } finally {
    s.reader.drop(name);
  }
}

async function pdfOf(s: PdfSession, ids: readonly string[], wish: Wish) {
  const hiding = [...new Set(ids)].filter((id) => boxesOver(s, id).length);
  const flat = new Map<string, Flat>();
  if (hiding.length)
    for await (const { id, canvas } of paint(s, hiding)) {
      const blob = await toBlob(canvas, "jpg");
      const picture = { bytes: new Uint8Array(await blob.arrayBuffer()), type: "jpg" } as const;
      const { page, layers } = await wordsLeft(s, pageOf(s, id));
      flat.set(id, { picture, words: [...page, ...layers] });
    }
  const read = new Map<string, Words[]>();
  for (const id of new Set(ids)) if (!flat.has(id)) read.set(id, await wordsRead(s, pageOf(s, id)));
  const { password, fixed, light } = wish;
  const extra = {
    notes: true,
    ...(password && { password }),
    ...(fixed && { fixed }),
    ...(light && { light }),
  };
  const bytes = await write(s, ids, { flat, read, ...extra });
  return new Blob([bytes as BlobPart], { type: "application/pdf" });
}

async function ready(s: PdfSession) {
  await Promise.all([FONT, ...usedFonts(s.engine)].map(ensureFont));
  await images.ready(s.engine);
}

// these pages as one file, for the window that prints
export async function forPrint(s: PdfSession) {
  await ready(s);
  return pdfOf(
    s,
    s.pages.map((p) => p.id),
    { format: "pdf", parts: [] },
  );
}

export async function save(s: PdfSession, wish: Wish) {
  const title = localDocs.get(s.id)?.title ?? "File";
  const name = safeName(title);
  await ready(s);
  const files: Out[] = [];
  if (wish.format === "docx" || wish.format === "txt") {
    const { wordsOf } = await import("./text");
    const pages = wish.parts.flat().map((id) => pageOf(s, id));
    files.push({
      name: `${name}.${wish.format}`,
      blob: await wordsOf(s, pages, wish.format, title),
    });
  } else if (wish.format === "pdf")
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
