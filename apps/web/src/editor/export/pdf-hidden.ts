import {
  beginText,
  endText,
  type PDFDocument,
  type PDFFont,
  PDFHexString,
  PDFName,
  type PDFOperator,
  type PDFPage,
  type PDFRef,
  setCharacterSqueeze,
  setFontAndSize,
  setTextMatrix,
  setTextRenderingMode,
  showText,
  TextRenderingMode,
} from "pdf-lib";

// single byte codes (no soft hyphen) whose helvetica widths stand in for the real glyphs; nothing is visible
const SLOTS = [...Array(256).keys()].filter(
  (b) => (b > 0x20 && b < 0x7f) || (b > 0xa0 && b !== 0xad),
);
const h2 = (n: number) => n.toString(16).padStart(2, "0");
const utf16 = (ch: string) =>
  [...Array(ch.length).keys()].map((i) => ch.charCodeAt(i).toString(16).padStart(4, "0")).join("");

function cmap(chars: string[]) {
  const pairs = chars.map((ch, i) => `<${h2(SLOTS[i]!)}> <${utf16(ch)}>`);
  const blocks: string[] = [];
  for (let i = 0; i < pairs.length; i += 100) {
    const b = pairs.slice(i, i + 100);
    blocks.push(`${b.length} beginbfchar\n${b.join("\n")}\nendbfchar`);
  }
  return `/CIDInit /ProcSet findresource begin\n12 dict begin\nbegincmap\n/CIDSystemInfo << /Registry (Adobe) /Ordering (UCS) /Supplement 0 >> def\n/CMapName /Arture-UCS def\n/CMapType 2 def\n1 begincodespacerange\n<00> <FF>\nendcodespacerange\n${blocks.join("\n")}\nendcmap\nCMapName currentdict /CMap defineresource pop\nend\nend`;
}

// invisible text over the outlines so the pdf can be searched, selected and read aloud.
// latin goes in helvetica; any other character gets a code in a helvetica copy whose
// ToUnicode map points back at it, in reading order, so indian scripts search too
export class HiddenText {
  private codes = new Map<string, [number, number]>();
  private sets: { ref: PDFRef; chars: string[] }[] = [];
  private pages: PDFPage[] = [];
  private latin: Set<number>;

  constructor(
    private doc: PDFDocument,
    private helv: PDFFont,
  ) {
    this.latin = new Set(helv.getCharacterSet());
  }

  page(p: PDFPage) {
    this.pages.push(p);
  }

  private code(ch: string): [number, number] {
    let c = this.codes.get(ch);
    if (!c) {
      let set = this.sets.at(-1);
      if (!set || set.chars.length === SLOTS.length) {
        set = { ref: this.doc.context.nextRef(), chars: [] };
        this.sets.push(set);
      }
      c = [this.sets.length - 1, set.chars.length];
      set.chars.push(ch);
      this.codes.set(ch, c);
    }
    return c;
  }

  ops(helvKey: PDFName, s: string, x: number, y: number, size: number, w: number) {
    const runs: { font: PDFName; hex: string; width: number }[] = [];
    for (const ch of s) {
      const latin = this.latin.has(ch.codePointAt(0)!);
      let font = helvKey;
      let byte: string;
      let sample = ch;
      if (latin) byte = this.helv.encodeText(ch).toString().slice(1, -1);
      else {
        const [set, i] = this.code(ch);
        font = PDFName.of(`AU${set}`);
        byte = h2(SLOTS[i]!);
        sample = String.fromCharCode(SLOTS[i]!);
      }
      const width = this.helv.widthOfTextAtSize(sample, size);
      const last = runs.at(-1);
      if (last?.font === font) {
        last.hex += byte;
        last.width += width;
      } else runs.push({ font, hex: byte, width });
    }
    const natural = runs.reduce((a, r) => a + r.width, 0);
    if (!natural) return [];
    const ops: PDFOperator[] = [
      beginText(),
      setTextRenderingMode(TextRenderingMode.Invisible),
      setCharacterSqueeze((w / natural) * 100),
      setTextMatrix(1, 0, 0, -1, x, y),
    ];
    for (const r of runs) ops.push(setFontAndSize(r.font, size), showText(PDFHexString.of(r.hex)));
    ops.push(endText());
    return ops;
  }

  // the extra fonts exist once every page has been written
  finish() {
    const ctx = this.doc.context;
    this.sets.forEach((set, i) => {
      const toUnicode = ctx.register(ctx.flateStream(cmap(set.chars)));
      ctx.assign(
        set.ref,
        ctx.obj({
          Type: "Font",
          Subtype: "Type1",
          BaseFont: "Helvetica",
          Encoding: "WinAnsiEncoding",
          ToUnicode: toUnicode,
        }),
      );
      for (const p of this.pages) p.node.setFontDictionary(PDFName.of(`AU${i}`), set.ref);
    });
  }
}
