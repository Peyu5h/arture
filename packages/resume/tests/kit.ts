import { readFileSync } from "node:fs";
import { join } from "node:path";
import { getDocument } from "pdfjs-dist/legacy/build/pdf.mjs";
import { type Bit, DESIGN, type FontId, layOut, linesOf, type Measure, type Resume } from "../src";
import { Faces } from "../src/write/faces";
import { writePdf } from "../src/write/pdf";

const FONTS = join(import.meta.dirname, "../../../apps/web/public/fonts/resume");
export const load = async (id: FontId) => new Uint8Array(readFileSync(join(FONTS, `${id}.ttf`)));
export async function measureFor(r: Resume): Promise<Measure> {
  const d = DESIGN[r.look.design];
  return (await Faces.load([d.top, d.head, d.strong, d.body, d.quiet], load)).measure;
}
export async function pdfOf(r: Resume) {
  const laid = layOut(r, await measureFor(r));
  return { laid, bytes: await writePdf(laid, r, load) };
}
export async function bitsOf(bytes: Uint8Array): Promise<Bit[][]> {
  const task = getDocument({ data: bytes.slice(), verbosity: 0 });
  const doc = await task.promise;
  const pages: Bit[][] = [];
  for (let n = 1; n <= doc.numPages; n++) {
    const { items } = await (await doc.getPage(n)).getTextContent();
    pages.push(
      items.flatMap((i) =>
        "str" in i
          ? [{ text: i.str, x: i.transform[4], y: i.transform[5], w: i.width, size: i.height }]
          : [],
      ),
    );
  }
  await task.destroy();
  return pages;
}
export const linesFrom = async (bytes: Uint8Array) => (await bitsOf(bytes)).flatMap(linesOf);
