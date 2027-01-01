import { type Line, linesOf, type Matrix, type Read, readPage, type Said } from "@arture/pdf";
import { AnnotationMode, OPS } from "pdfjs-dist";
import type { Reader } from "./reader";
import { placed, type Scans, scanName } from "./scan/placed";
import { placeOf, type Source, viewOf } from "./sheets";

// the seen ones are what can be changed: words over a scan are only there to be found
export type PageWords = Read & {
  lines: Line[];
  seen: Line[];
  // a picture of a page, whose words nobody has read yet
  scan: boolean;
};
type More = { w: number; h: number; scan: Said[]; pictured: boolean };
const KEPT = 60;
const PICTURES: ReadonlySet<number> = new Set([OPS.paintImageXObject, OPS.paintInlineImageXObject]);
// px a line may stand below the edge and still show
const OVER = 4;

// what the pages say, read when it is first asked for. counted on the page as the file has it, so
// a string keeps its number whatever was taken out before
export class Words {
  private read = new Map<string, Promise<Read & More>>();

  constructor(
    private reader: Reader,
    private scans: Scans,
  ) {
    scans.observe(() => this.read.clear());
  }

  private whole(source: Source) {
    const key = placeOf(source);
    const known = this.read.get(key);
    if (known) return known;
    const read = this.look(source);
    read.catch(() => this.read.delete(key));
    this.read.set(key, read);
    const [oldest] = this.read.keys();
    if (this.read.size > KEPT && oldest) this.read.delete(oldest);
    return read;
  }

  private async look(source: Source) {
    const page = await this.reader.page(source.file, source.page);
    const list = await page.getOperatorList({ annotationMode: AnnotationMode.DISABLE });
    const pictured = list.fnArray.some((fn) => PICTURES.has(fn));
    const { view, w, h } = viewOf(page, source);
    const scan = placed(this.scans.get(scanName(source)) ?? [], page, source);
    return { ...readPage(list, OPS, view.transform as unknown as Matrix), scan, pictured, w, h };
  }

  // without the strings that were taken out
  async page(source: Source): Promise<PageWords> {
    const { said, letters, scan, pictured, w, h } = await this.whole(source);
    const gone = new Set(source.gone.map(([n]) => n));
    const inside = ({ x, y }: Line) => x < w && y > 0 && y < h + OVER;
    const lines = linesOf([...said.filter((s) => !gone.has(s.n)), ...scan]).filter(inside);
    const seen = lines.filter((l) => !l.strings[0]!.hidden);
    return { said, letters, lines, seen, scan: pictured && !lines.length };
  }
}
