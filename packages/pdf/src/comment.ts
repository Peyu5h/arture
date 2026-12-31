import { PDFHexString, PDFName, type PDFPage, PDFString } from "@cantoo/pdf-lib";
import { onPage } from "./sheet";

// what somebody says about a place on a page, from its top left corner as the page is seen
export type Comment = { text: string; x: number; y: number; color: readonly number[] };

// as large as readers draw the icon
const SIDE = 22;

// comments as other readers know them, which draw the icon themselves and do not print it. h is how high the page is seen
export function comment(page: PDFPage, comments: readonly Comment[], h: number) {
  const { context } = page.doc;
  const [a, b, c, d, e, f] = onPage(page);
  const at = (x: number, y: number) => [a * x + c * y + e, b * x + d * y + f] as const;
  for (const { text, x, y, color } of comments) {
    const [x1, y1] = at(x, h - y);
    const [x2, y2] = at(x + SIDE, h - y - SIDE);
    const note = context.obj({
      Type: "Annot",
      Subtype: "Text",
      Rect: [Math.min(x1, x2), Math.min(y1, y2), Math.max(x1, x2), Math.max(y1, y2)],
      Contents: PDFHexString.fromText(text),
      Name: "Comment",
      C: [...color],
      M: PDFString.fromDate(new Date()),
      CreationDate: PDFString.fromDate(new Date()),
    });
    note.set(PDFName.of("P"), page.ref);
    page.node.addAnnot(context.register(note));
  }
}
