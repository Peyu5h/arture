import { gradientLine } from "@arture/engine";
import type { Gradient } from "@arture/schema";
import { type PDFDocument, PDFName, PDFOperator, PDFOperatorNames, type PDFPage } from "pdf-lib";

// a colour as it looks on white paper, since a shading cannot be see-through
function onPaper(c: string) {
  const a = c.length === 9 ? parseInt(c.slice(7), 16) / 255 : 1;
  return [1, 3, 5].map((i) => (parseInt(c.slice(i, i + 2), 16) / 255) * a + 1 - a);
}

// fills the page with a gradient of its own, sharp at any size
export function shade(
  doc: PDFDocument,
  pdf: PDFPage,
  g: Gradient,
  { w, h }: { w: number; h: number },
) {
  const stops = [...g.stops].sort((a, b) => a.o - b.o);
  const all = [{ ...stops[0]!, o: 0 }, ...stops, { ...stops.at(-1)!, o: 1 }];
  const steps = all.slice(1).flatMap((to, i) => (to.o > all[i]!.o ? [{ from: all[i]!, to }] : []));
  const l = gradientLine(g, w, h);
  const linear = g.t === "linear";
  const shading = doc.context.obj({
    ShadingType: linear ? 2 : 3,
    ColorSpace: "DeviceRGB",
    Coords: linear ? [l.x1, l.y1, l.x2, l.y2] : [w / 2, h / 2, 0, w / 2, h / 2, Math.max(w, h) / 2],
    Extend: [true, true],
    Function: {
      FunctionType: 3,
      Domain: [0, 1],
      Functions: steps.map(({ from, to }) => ({
        FunctionType: 2,
        Domain: [0, 1],
        C0: onPaper(from.c),
        C1: onPaper(to.c),
        N: 1,
      })),
      Bounds: steps.slice(1).map((s) => s.from.o),
      Encode: steps.flatMap(() => [0, 1]),
    },
  });
  const key = PDFName.of("Ground");
  pdf.node
    .normalizedEntries()
    .Resources.set(PDFName.of("Shading"), doc.context.obj({ Ground: shading }));
  return [PDFOperator.of(PDFOperatorNames.ShadingFill, [key])];
}
