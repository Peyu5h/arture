import { type Line, linesOf, type Matrix, type Read, readPage } from "@arture/pdf";
import { AnnotationMode, OPS } from "pdfjs-dist";
import type { Reader } from "./reader";
import type { Source } from "./sheets";

// the seen ones are what can be changed: words over a scan are only there to be found
export type PageWords = Read & { lines: Line[]; seen: Line[] };
const KEPT = 60;

// what the pages say, read when it is first asked for. counted on the page as the file has it, so
// a string keeps its number whatever was taken out before
export class Words {
  private read = new Map<string, Promise<Read>>();

  constructor(private reader: Reader) {}

  private whole(source: Source) {
    const key = `${source.file}/${source.page}/${source.turn}`;
    const known = this.read.get(key);
    if (known) return known;
    const read = this.look(source);
    read.catch(() => this.read.delete(key));
    this.read.set(key, read);
    const [oldest] = this.read.keys();
    if (this.read.size > KEPT && oldest) this.read.delete(oldest);
    return read;
  }

  private async look({ file, page: n, turn }: Source) {
    const page = await this.reader.page(file, n);
    const list = await page.getOperatorList({ annotationMode: AnnotationMode.DISABLE });
    const view = page.getViewport({ scale: 1, rotation: (page.rotate + turn) % 360 });
    return readPage(list, OPS, view.transform as unknown as Matrix);
  }

  // without the strings that were taken out
  async page(source: Source): Promise<PageWords> {
    const { said, letters } = await this.whole(source);
    const gone = new Set(source.gone.map(([n]) => n));
    const lines = linesOf(said.filter((s) => !gone.has(s.n)));
    return { said, letters, lines, seen: lines.filter((l) => !l.strings[0]!.hidden) };
  }
}
