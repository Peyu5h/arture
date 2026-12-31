import type { PDFDocumentProxy } from "pdfjs-dist";
import { type Box, boxOf } from "../form/fields";
import type { PdfSession } from "../session";
import type { Source } from "../sheets";

// what pdf.js says of things that lie on a page, as far as it is used here
type Raw = {
  subtype: string;
  rect: number[];
  contentsObj?: { str: string };
  titleObj?: { str: string };
  // only of a kind that is safe to open
  url?: string;
  dest?: Parameters<typeof pageAt>[1];
};

async function rawOn(s: PdfSession, { file, page: n, turn }: Source) {
  const page = await s.reader.page(file, n);
  const view = page.getViewport({ scale: 1, rotation: (page.rotate + turn) % 360 });
  return { all: (await page.getAnnotations()) as Raw[], view };
}

// comments that came with the file
export type Said = { by: string; text: string };
export async function commentsIn(s: PdfSession, source: Source): Promise<Said[]> {
  const { all } = await rawOn(s, source);
  return all.flatMap(({ subtype, contentsObj, titleObj }) => {
    const text = contentsObj?.str.trim();
    const plain = !["Widget", "Link", "Popup"].includes(subtype);
    return plain && text ? { by: titleObj?.str.trim() ?? "", text } : [];
  });
}

// the page of its file a place in it lies on
export async function pageAt(
  doc: PDFDocumentProxy,
  dest: Awaited<ReturnType<PDFDocumentProxy["getOutline"]>>[number]["dest"],
) {
  const [to] = (typeof dest === "string" ? await doc.getDestination(dest) : dest) ?? [];
  if (typeof to === "number") return to;
  return to ? doc.getPageIndex(to).catch(() => null) : null;
}

export type Link = { box: Box; to: { url: string } | { file: string; page: number } };
export async function linksIn(s: PdfSession, source: Source): Promise<Link[]> {
  const { all, view } = await rawOn(s, source);
  const doc = await s.reader.file(source.file);
  const links = await Promise.all(
    all.map(async ({ subtype, rect, url, dest }): Promise<Link[]> => {
      if (subtype !== "Link") return [];
      const box = boxOf(rect, view);
      if (url) return [{ box, to: { url } }];
      const page = dest ? await pageAt(doc, dest) : null;
      return page === null ? [] : [{ box, to: { file: source.file, page } }];
    }),
  );
  return links.flat();
}
