import type { Line } from "@arture/pdf";
import type { PDFDocumentProxy } from "pdfjs-dist";
import type { PdfSession } from "./session";

export type Entry = { title: string; level: number; page: string };
type Outline = Awaited<ReturnType<PDFDocumentProxy["getOutline"]>>;
// deeper parts say no more in a narrow list
const DEEPEST = 4;

async function pageAt(doc: PDFDocumentProxy, dest: Outline[number]["dest"]) {
  const [to] = (typeof dest === "string" ? await doc.getDestination(dest) : dest) ?? [];
  if (typeof to === "number") return to;
  return to ? doc.getPageIndex(to).catch(() => null) : null;
}

async function read(doc: PDFDocumentProxy, items: Outline, level: number): Promise<Raw[]> {
  const parts = await Promise.all(
    items.map(async ({ title, dest, items }) => [
      { title: title.trim(), level, at: await pageAt(doc, dest) },
      ...(level < DEEPEST ? await read(doc, items as Outline, level + 1) : []),
    ]),
  );
  return parts.flat();
}
type Raw = { title: string; level: number; at: number | null };

const LONGEST = 90;
// pages that are read for headings
const READ = 200;
const half = (size: number) => Math.round(size * 2) / 2;
// lines that are set larger than what most of the words are, the largest first
export function headingsIn(pages: readonly { id: string; lines: readonly Line[] }[]): Entry[] {
  const written = new Map<number, number>();
  for (const { size, text } of pages.flatMap((p) => p.lines))
    written.set(half(size), (written.get(half(size)) ?? 0) + text.length);
  const [body = 0] = [...written].sort((a, b) => b[1] - a[1])[0] ?? [];
  const heads = pages.flatMap(({ id, lines }) =>
    lines.flatMap(({ size, text }) => {
      const title = text.trim();
      const fits = half(size) >= body * 1.1 && title.length <= LONGEST && /\p{L}{2}/u.test(title);
      return fits ? [{ title, page: id, size: half(size) }] : [];
    }),
  );
  const sizes = [...new Set(heads.map((h) => h.size))].sort((a, b) => b - a);
  return heads.map(({ title, page, size }) => ({
    title,
    page,
    level: Math.min(DEEPEST, sizes.indexOf(size)),
  }));
}

// the table of contents of every file in it, as far as its pages are still there. a file
// without one gets the headings that can be told by their size
export async function contentsOf(s: PdfSession): Promise<Entry[]> {
  const files = [...new Set(s.pages.flatMap((p) => p.source?.file ?? []))];
  const all = await Promise.all(
    files.map(async (file) => {
      const doc = await s.reader.file(file);
      const outline: Outline | null = await doc.getOutline();
      const lines = outline ? await read(doc, outline, 0) : [];
      const where = new Map(
        s.pages.flatMap((p) => (p.source?.file === file ? [[p.source.page, p.id]] : [])),
      );
      return lines.flatMap(({ title, level, at }) => {
        const page = at === null ? undefined : where.get(at);
        return title && page ? [{ title, level, page }] : [];
      });
    }),
  );
  const listed = all.flat();
  if (listed.length) return listed;
  const pages: { id: string; lines: Line[] }[] = [];
  for (const { id, source } of s.pages.slice(0, READ)) {
    const words = source && (await s.words.page(source).catch(() => null));
    pages.push({ id, lines: words?.seen ?? [] });
  }
  return headingsIn(pages);
}
