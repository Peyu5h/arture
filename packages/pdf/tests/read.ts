import { getDocument, OPS } from "pdfjs-dist/legacy/build/pdf.mjs";
import { linesOf, type Matrix, strings } from "../src";

export const FONTS = new URL("../node_modules/pdfjs-dist/standard_fonts/", import.meta.url)
  .pathname;

export async function openPdf(bytes: Uint8Array) {
  return getDocument({ data: bytes.slice(), verbosity: 0, standardFontDataUrl: FONTS }).promise;
}

// what a page says, read the way the editor reads it
export async function readPage(bytes: Uint8Array, n = 1) {
  const page = await (await openPdf(bytes)).getPage(n);
  const list = await page.getOperatorList({ annotationMode: 0 });
  const said = strings(list, OPS, page.getViewport({ scale: 1 }).transform as unknown as Matrix);
  return { said, lines: linesOf(said) };
}
