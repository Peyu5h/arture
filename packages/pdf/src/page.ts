import {
  decodePDFRawStream,
  PDFArray,
  PDFDict,
  PDFName,
  type PDFPage,
  PDFRawStream,
  PDFStream,
} from "@cantoo/pdf-lib";

export const RESOURCES = PDFName.of("Resources");
export const XOBJECT = PDFName.of("XObject");
const SUBTYPE = PDFName.of("Subtype");
const FORM = PDFName.of("Form");

export const bytesOf = (s: PDFStream) =>
  s instanceof PDFRawStream ? decodePDFRawStream(s).decode() : s.getContents();

// the content of a page as one piece
export function pageBytes(page: PDFPage) {
  const all = page.node.Contents();
  if (!all) return new Uint8Array();
  const streams =
    all instanceof PDFArray
      ? all.asArray().flatMap((_, i) => all.lookupMaybe(i, PDFStream) ?? [])
      : [all];
  const parts = streams.map(bytesOf);
  const out = new Uint8Array(parts.reduce((n, p) => n + p.length + 1, 0));
  let at = 0;
  for (const p of parts) {
    out.set(p, at);
    // two streams may meet in the middle of nothing, never of a word
    out[at + p.length] = 10;
    at += p.length + 1;
  }
  return out;
}

// a drawing that a page uses by name, if that is what the name stands for
export function formOf(name: string, resources: PDFDict | undefined) {
  const form = resources?.lookupMaybe(XOBJECT, PDFDict)?.lookup(PDFName.of(name));
  return form instanceof PDFStream && form.dict.get(SUBTYPE) === FORM ? form : null;
}
