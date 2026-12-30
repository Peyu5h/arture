import { PDFDocument } from "@cantoo/pdf-lib";
import { type Gone, strip } from "./strip";

// single pages of a file without some of their strings, to be shown while the file stays whole
export class Cutter {
  private constructor(private doc: PDFDocument) {}

  static async open(bytes: Uint8Array) {
    return new Cutter(await PDFDocument.load(bytes, { updateMetadata: false }));
  }

  async cut(page: number, gone: readonly Gone[], strings: number) {
    const one = await PDFDocument.create({ updateMetadata: false });
    const [copy] = await one.copyPages(this.doc, [page]);
    if (!copy) throw new Error("The page is missing");
    strip(copy, gone, strings);
    one.addPage(copy);
    return one.save({ useObjectStreams: false, updateFieldAppearances: false });
  }
}
