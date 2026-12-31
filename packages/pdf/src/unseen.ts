import {
  beginText,
  endText,
  PDFOperatorNames as Op,
  type PDFDocument,
  PDFHexString,
  PDFNumber,
  PDFOperator,
  type PDFPage,
  type PDFRef,
  PDFString,
  popGraphicsState,
  pushGraphicsState,
  setFontAndSize,
  setTextMatrix,
  setTextRenderingMode,
  TextRenderingMode,
} from "@cantoo/pdf-lib";
import { times } from "./matrix";
import { onPage } from "./sheet";

// words where they stand on the page as it is seen, in points from its top left corner
export type Words = { text: string; x: number; y: number; angle: number; w: number; size: number };

// every letter is half as wide as it is high, and stretched to the width it really has
const WIDTH = 0.5;
const NAME = "ArtureWords";
const LETTERS = `/CIDInit /ProcSet findresource begin
12 dict begin
begincmap
/CIDSystemInfo << /Registry (Adobe) /Ordering (UCS) /Supplement 0 >> def
/CMapName /Adobe-Identity-UCS def
/CMapType 2 def
1 begincodespacerange
<0000> <FFFF>
endcodespacerange
1 beginbfrange
<0000> <FFFF> <0000>
endbfrange
endcmap
CMapName currentdict /CMap defineresource pop
end
end`;

// a font without letters: it only says which ones are meant, so it writes every script
function fontOf({ context }: PDFDocument): PDFRef {
  const about = context.obj({
    Type: "FontDescriptor",
    FontName: NAME,
    Flags: 4,
    FontBBox: [0, 0, 500, 1000],
    ItalicAngle: 0,
    Ascent: 800,
    Descent: -200,
    CapHeight: 700,
    StemV: 80,
  });
  const font = context.obj({
    Type: "Font",
    Subtype: "CIDFontType2",
    BaseFont: NAME,
    CIDSystemInfo: {
      Registry: PDFString.of("Adobe"),
      Ordering: PDFString.of("Identity"),
      Supplement: 0,
    },
    FontDescriptor: context.register(about),
    CIDToGIDMap: "Identity",
    DW: WIDTH * 1000,
  });
  return context.register(
    context.obj({
      Type: "Font",
      Subtype: "Type0",
      BaseFont: NAME,
      Encoding: "Identity-H",
      DescendantFonts: [context.register(font)],
      ToUnicode: context.register(context.flateStream(LETTERS)),
    }),
  );
}

const codes = (text: string) =>
  PDFHexString.of(
    [...Array(text.length).keys()]
      .map((i) => text.charCodeAt(i).toString(16).padStart(4, "0"))
      .join(""),
  );

// makes words that are drawn as shapes, or are a part of a picture, words again: to be found and
// copied, but not seen
export function writer(doc: PDFDocument) {
  let font: PDFRef | undefined;
  return (page: PDFPage, words: readonly Words[], h: number) => {
    const said = words.filter((w) => w.text.trim() && w.w > 0 && w.size > 0);
    if (!said.length) return;
    font ??= fontOf(doc);
    const key = page.node.newFontDictionary("Words", font);
    const place = onPage(page);
    page.pushOperators(
      pushGraphicsState(),
      beginText(),
      setTextRenderingMode(TextRenderingMode.Invisible),
      ...said.flatMap(({ text, x, y, angle, w, size }) => {
        const a = (-angle * Math.PI) / 180;
        const [cos, sin] = [Math.cos(a), Math.sin(a)];
        const stretch = (w / (text.length * WIDTH * size)) * 100;
        return [
          setFontAndSize(key, size),
          PDFOperator.of(Op.SetTextHorizontalScaling, [PDFNumber.of(stretch)]),
          setTextMatrix(...times(place, [cos, sin, -sin, cos, x, h - y])),
          PDFOperator.of(Op.ShowText, [codes(text)]),
        ];
      }),
      endText(),
      popGraphicsState(),
    );
  };
}
