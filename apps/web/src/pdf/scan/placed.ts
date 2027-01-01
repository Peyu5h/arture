import type { Said } from "@arture/pdf";
import type { PDFPageProxy } from "pdfjs-dist";
import type * as Y from "yjs";
import { type Source, viewOf } from "../sheets";

// a word of a scan where it stands on the page of its file, not turned and not cut
export type Found = [text: string, x: number, y: number, w: number, size: number, angle: number];
// by the page of the file, so every copy of a page has them
export type Scans = Y.Map<Found[]>;
export const scanName = ({ file, page }: Pick<Source, "file" | "page">) => `${file}/${page}`;

// the words as strings of the page the way it is seen now. they are only there to be found
export function placed(found: readonly Found[], page: PDFPageProxy, source: Source): Said[] {
  const plain = viewOf(page, { turn: 0 }).view;
  const { view } = viewOf(page, source);
  return found.map(([text, x, y, w, size, angle]) => {
    const [px, py] = plain.convertToPdfPoint(x, y) as [number, number];
    const [sx, sy] = view.convertToViewportPoint(px, py) as [number, number];
    return {
      n: -1,
      text,
      x: sx,
      y: sy,
      angle: (angle + source.turn) % 360,
      w,
      size,
      ends: [...text].map((_, i, all) => (w * (i + 1)) / all.length),
      stretch: 1,
      font: "",
      color: "#000000",
      hidden: true,
      room: 0,
    };
  });
}
