import { degrees, PDFDict, PDFDocument, PDFName, PDFPage } from "@cantoo/pdf-lib";
import { type Comment, comment } from "./comment";
import { dropFields, fill, fix, hasForm, type Values } from "./form";
import { prune } from "./prune";
import { crop, flat, lay, type Picture, quarter, twin } from "./sheet";
import { type Repack, shrink } from "./shrink";
import { type Gone, strip } from "./strip";
import { sweep } from "./sweep";
import { type Words, writer } from "./unseen";

// a page of the file to be made: from a file, or blank where it names none
export type Sheet = {
  w: number;
  h: number;
  from?: {
    file: string;
    page: number;
    turn: number;
    // px cut away at the top, right, bottom and left, as it is seen
    off?: readonly [number, number, number, number] | undefined;
    gone: readonly Gone[];
    strings: number;
  };
  // the page of the drawings that lies over it
  over?: number;
  // what is written on it that would otherwise only be shapes
  words?: readonly Words[];
  comments?: readonly Comment[];
  // the page as one picture, in place of everything that was on it
  picture?: Picture;
};

export type Job = {
  files: ReadonlyMap<string, Uint8Array>;
  sheets: readonly Sheet[];
  // what lies over the pages, itself a pdf
  drawings?: Uint8Array;
  // by file
  values?: Readonly<Record<string, Values>>;
  // fields can no longer be changed
  fixed?: boolean;
  title: string;
  password?: string;
};

const load = (bytes: Uint8Array) => PDFDocument.load(bytes, { updateMetadata: false });
const INHERITED = ["Resources", "MediaBox", "CropBox", "Rotate"].map((k) => PDFName.of(k));

// the file most pages come from, whose form, bookmarks and details the new one keeps
function mainOf(sheets: readonly Sheet[]) {
  const count = new Map<string, number>();
  for (const { from } of sheets) if (from) count.set(from.file, (count.get(from.file) ?? 0) + 1);
  return [...count].sort(([, a], [, b]) => b - a)[0]?.[0];
}

async function open(job: Job, file: string, fixed: boolean) {
  const bytes = job.files.get(file);
  if (!bytes) throw new Error("A file these pages come from is missing");
  const doc = await load(bytes);
  if (!hasForm(doc)) return doc;
  fill(doc, job.values?.[file] ?? {});
  if (fixed) fix(doc);
  return doc;
}

// the pages of a file, each with what it had from its place in the file written on it
function loose(doc: PDFDocument) {
  const pages = doc.getPages();
  for (const { node } of pages)
    for (const key of INHERITED) {
      const value = node.getInheritableAttribute(key);
      if (value && !node.has(key)) node.set(key, value);
    }
  return pages;
}

function blank(doc: PDFDocument, w: number, h: number) {
  const page = PDFPage.create(doc);
  page.setSize(w, h);
  return page;
}

// the page for every sheet, in order. the first use of a page of the main file is that page, so
// what points at it still does
async function pagesOf(doc: PDFDocument, main: string | undefined, job: Job) {
  const own = main ? loose(doc) : [];
  const used = new Set<number>();
  const others = new Map<string, number[]>();
  const pages = job.sheets.map(({ from, w, h }, i) => {
    if (!from) return blank(doc, w, h);
    if (from.file !== main) {
      others.set(from.file, [...(others.get(from.file) ?? []), i]);
      return null;
    }
    const page = own[from.page]!;
    const again = used.has(from.page);
    used.add(from.page);
    return again ? twin(page) : page;
  });
  for (const [file, places] of others) {
    // a second form cannot join the first, so what it holds becomes a part of its pages
    const source = await open(job, file, true);
    const copies = await doc.copyPages(
      source,
      places.map((i) => job.sheets[i]!.from!.page),
    );
    places.forEach((i, k) => {
      pages[i] = copies[k]!;
    });
  }
  return pages.filter((p) => p !== null);
}

// puts these pages in the file, in this order and no others
function order(doc: PDFDocument, pages: readonly PDFPage[]) {
  const nodes = pages.map((p) => p.node);
  while (doc.getPageCount()) doc.removePage(doc.getPageCount() - 1);
  pages.forEach((page, i) => {
    doc.context.assign(page.ref, nodes[i]!);
    doc.addPage(page);
  });
}

// takes from a page what its sheet says
async function cutDown(page: PDFPage, sheet: Sheet) {
  if (sheet.picture) await flat(page, sheet.picture, sheet.w, sheet.h);
  else if (sheet.from) strip(page, sheet.from.gone, sheet.from.strings);
  if (!sheet.from || sheet.picture) return;
  page.setRotation(degrees(quarter(page.getRotation().angle + sheet.from.turn)));
  if (sheet.from.off) crop(page, sheet.from.off);
}

// lays the drawings over their pages
async function layOver(doc: PDFDocument, pages: readonly PDFPage[], { drawings, sheets }: Job) {
  const lain = [...new Set(sheets.flatMap((s) => (s.over === undefined ? [] : [s.over])))];
  const all = drawings && lain.length ? await doc.embedPdf(drawings, lain) : [];
  const say = writer(doc);
  pages.forEach((page, i) => {
    const { over, words, comments, w, h } = sheets[i]!;
    const drawing = over === undefined ? undefined : all[lain.indexOf(over)];
    if (drawing) lay(page, drawing, w, h);
    if (words) say(page, words, h);
    if (comments) comment(page, comments, h);
  });
}

// what a page no longer shows must not stay in the file by another way: a list of pictures that
// pages share, or the description of the file for those who have it read to them
function forget(doc: PDFDocument, pages: readonly PDFPage[]) {
  for (const page of pages) prune(page);
  doc.catalog.delete(PDFName.of("StructTreeRoot"));
  doc.catalog.delete(PDFName.of("MarkInfo"));
}

// where a file repeats what is on its pages: bookmarks, files inside it, and notes about itself
const BESIDES = ["Outlines", "Metadata", "PieceInfo", "AF", "Collection"];
const ABOUT = ["Subject", "Keywords", "Author"];
function silence(doc: PDFDocument) {
  for (const key of BESIDES) doc.catalog.delete(PDFName.of(key));
  doc.catalog.lookupMaybe(PDFName.of("Names"), PDFDict)?.delete(PDFName.of("EmbeddedFiles"));
  const about = doc.context.lookupMaybe(doc.context.trailerInfo.Info, PDFDict);
  for (const key of ABOUT) about?.delete(PDFName.of(key));
}

// with a way to pack pictures anew, the file is made as light as it can be
export async function write(job: Job, repack?: Repack) {
  const main = mainOf(job.sheets);
  const doc = main ? await open(job, main, !!job.fixed) : await PDFDocument.create();
  const before = main ? doc.getPageCount() : 0;
  const pages = await pagesOf(doc, main, job);
  const hidden = pages.filter((_, i) => job.sheets[i]!.picture);
  if (hidden.length) {
    if (hasForm(doc)) dropFields(doc, hidden);
    silence(doc);
  }
  order(doc, pages);

  for (const [i, page] of pages.entries()) await cutDown(page, job.sheets[i]!);
  const kept = new Set(job.sheets.flatMap((s) => (s.from?.file === main ? [s.from?.page] : [])));
  if (hidden.length || kept.size < before || job.sheets.some((s) => s.from?.gone.length))
    forget(
      doc,
      pages.filter((_, i) => !job.sheets[i]!.picture),
    );
  // after that, since what is laid over a page is not in its content yet
  await layOver(doc, pages, job);

  doc.setTitle(job.title);
  doc.setProducer("Arture");
  doc.setModificationDate(new Date());
  await doc.flush();
  sweep(doc);
  if (repack) await shrink(doc, repack);
  if (job.password) doc.encrypt({ userPassword: job.password, ownerPassword: job.password });
  return doc.save({ useObjectStreams: true, updateFieldAppearances: false });
}
