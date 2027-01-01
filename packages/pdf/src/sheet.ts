import {
  concatTransformationMatrix,
  drawObject,
  PDFArray,
  PDFDict,
  type PDFEmbeddedPage,
  PDFName,
  PDFNumber,
  PDFPage,
  popGraphicsState,
  pushGraphicsState,
} from "@cantoo/pdf-lib";
import type { Matrix } from "./matrix";

export type Turn = 0 | 90 | 180 | 270;
type Box = { x: number; y: number; w: number; h: number };

// what is left of a page that turns into a picture
const KEPT = new Set(["Type", "Parent"].map((k) => PDFName.of(k)));

export const quarter = (degrees: number) => ((Math.round(degrees / 90) & 3) * 90) as Turn;

// the part of a page that is seen, as the reader works it out: what the two boxes share
export function seen(page: PDFPage): Box {
  const [crop, media] = [page.getCropBox(), page.getMediaBox()];
  const [x, y] = [Math.max(crop.x, media.x), Math.max(crop.y, media.y)];
  const w = Math.min(crop.x + crop.width, media.x + media.width) - x;
  const h = Math.min(crop.y + crop.height, media.y + media.height) - y;
  return w > 0 && h > 0 ? { x, y, w, h } : { ...media, w: media.width, h: media.height };
}

// from a page as it is seen, its lower left corner first, to the page as it is written
export function upright(box: Box, turn: Turn, unit: number): Matrix {
  const k = 1 / unit;
  if (turn === 90) return [0, k, -k, 0, box.x + box.w, box.y];
  if (turn === 180) return [-k, 0, 0, -k, box.x + box.w, box.y + box.h];
  if (turn === 270) return [0, -k, k, 0, box.x, box.y + box.h];
  return [k, 0, 0, k, box.x, box.y];
}

const unitOf = (page: PDFPage) => {
  const unit = page.node.lookup(PDFName.of("UserUnit"));
  return unit instanceof PDFNumber ? unit.asNumber() : 1;
};

// the same for a page of a file
export const onPage = (page: PDFPage) =>
  upright(seen(page), quarter(page.getRotation().angle), unitOf(page));

// shows only what is left once these strips are cut away, as the page is seen
export function crop(page: PDFPage, [top, right, bottom, left]: readonly number[]) {
  const box = seen(page);
  const turned = quarter(page.getRotation().angle) % 180 !== 0;
  const unit = unitOf(page);
  const [w, h] = (turned ? [box.h, box.w] : [box.w, box.h]).map((v) => v * unit) as [
    number,
    number,
  ];
  const [a, b, c, d, e, f] = onPage(page);
  const at = (x: number, y: number) => [a * x + c * y + e, b * x + d * y + f] as const;
  const [x1, y1] = at(left!, bottom!);
  const [x2, y2] = at(w - right!, h - top!);
  const [x, y] = [Math.min(x1, x2), Math.min(y1, y2)];
  page.setMediaBox(x, y, Math.abs(x2 - x1), Math.abs(y2 - y1));
  page.setCropBox(x, y, Math.abs(x2 - x1), Math.abs(y2 - y1));
}

// lays a finished drawing over the page the way it is seen, as large as the page
export function lay(page: PDFPage, drawing: PDFEmbeddedPage, w: number, h: number) {
  const key = page.node.newXObject("Arture", drawing.ref);
  page.pushOperators(
    pushGraphicsState(),
    concatTransformationMatrix(...onPage(page)),
    concatTransformationMatrix(w / drawing.width, 0, 0, h / drawing.height, 0, 0),
    drawObject(key),
    popGraphicsState(),
  );
}

// a second page with the same content. fields stay with the first, since a field has one place
export function twin(page: PDFPage) {
  const { context } = page.doc;
  const node = page.node.clone();
  // a list both had would grow for both when something is laid over one of them
  const content = node.Contents();
  if (content instanceof PDFArray) node.set(PDFName.of("Contents"), context.obj(content.asArray()));
  const notes = node.Annots();
  if (notes) {
    const kept = notes.asArray().filter((_, i) => {
      return notes.lookupMaybe(i, PDFDict)?.get(PDFName.of("Subtype")) !== PDFName.of("Widget");
    });
    node.set(PDFName.of("Annots"), context.obj(kept));
  }
  return PDFPage.of(node, context.register(node), page.doc);
}

export type Picture = { bytes: Uint8Array; type: "png" | "jpg" };

// makes a page its own picture and nothing else, as large as it is seen
export async function flat(page: PDFPage, { bytes, type }: Picture, w: number, h: number) {
  const { doc, node } = page;
  const image = await (type === "png" ? doc.embedPng(bytes) : doc.embedJpg(bytes));
  for (const key of node.keys()) if (!KEPT.has(key)) node.delete(key);
  const { context } = doc;
  const content = context.contentStream([
    pushGraphicsState(),
    concatTransformationMatrix(w, 0, 0, h, 0, 0),
    drawObject("Page"),
    popGraphicsState(),
  ]);
  node.set(PDFName.of("Resources"), context.obj({ XObject: { Page: image.ref } }));
  node.set(PDFName.of("Contents"), context.register(content));
  node.set(PDFName.of("MediaBox"), context.obj([0, 0, w, h]));
}
