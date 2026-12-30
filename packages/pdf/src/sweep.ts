import {
  PDFArray,
  PDFDict,
  type PDFDocument,
  PDFName,
  type PDFObject,
  PDFRef,
  PDFStream,
} from "@cantoo/pdf-lib";

const TYPE = PDFName.of("Type");
const PAGE = PDFName.of("Page");

function* inside(o: PDFObject): Iterable<PDFObject> {
  if (o instanceof PDFArray) yield* o.asArray();
  else if (o instanceof PDFDict) yield* o.values();
  else if (o instanceof PDFStream) yield* o.dict.values();
}

// drops every object the file has no use for. a page that was removed is not only out of sight but
// out of the file, also when a link or a bookmark still points at it
export function sweep(doc: PDFDocument) {
  const { context } = doc;
  const shown = new Set(doc.getPages().map((p) => p.ref));
  for (const [ref, o] of context.enumerateIndirectObjects())
    if (o instanceof PDFDict && o.get(TYPE) === PAGE && !shown.has(ref)) context.delete(ref);

  const { Root, Info } = context.trailerInfo;
  const used = new Set<PDFRef>();
  const next = [Root, Info].filter((o) => o !== undefined);
  for (let o = next.pop(); o; o = next.pop()) {
    if (o instanceof PDFRef) {
      if (used.has(o)) continue;
      used.add(o);
      const target = context.lookup(o);
      if (target) next.push(target);
    } else next.push(...inside(o));
  }
  for (const [ref] of context.enumerateIndirectObjects()) if (!used.has(ref)) context.delete(ref);
}
