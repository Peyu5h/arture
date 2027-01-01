/// <reference path="./fontkit.d.ts" />
import { create } from "fontkit";
import {
  beginText,
  endText,
  PDFArray,
  PDFDocument,
  type PDFFont,
  PDFHexString,
  PDFNumber,
  PDFOperator,
  PDFOperatorNames,
  type PDFPage,
  PDFString,
  popGraphicsState,
  pushGraphicsState,
  rgb,
  setCharacterSpacing,
  setFillingRgbColor,
  setFontAndSize,
  setTextMatrix,
} from "pdf-lib";
import type { FontId } from "../fonts";
import type { Laid, Piece } from "../layout";
import type { Resume } from "../model";
import { Faces, type Load } from "./faces";

type Words = Extract<Piece, { t: "text" }>;
const rgbOf = (hex: string) =>
  [1, 3, 5].map((i) => Number.parseInt(hex.slice(i, i + 2), 16) / 255) as [number, number, number];

// pdf-lib asks for a stream, which this fontkit no longer has
const kit = {
  create(bytes: Uint8Array) {
    const font = create(bytes);
    const createSubset = font.createSubset.bind(font);
    font.createSubset = () =>
      Object.assign(createSubset(), {
        encodeStream(this: { encode(): Uint8Array }) {
          const on = (name: string, then: (bytes?: Uint8Array) => void) => {
            if (name === "data") queueMicrotask(() => then(this.encode()));
            if (name === "end") queueMicrotask(() => queueMicrotask(() => then()));
            return { on };
          };
          return { on };
        },
      });
    return font;
  },
};

// the same pages as on the screen, with words that can be picked, searched and read by a program
export async function writePdf(laid: Laid, { person }: Resume, load: Load): Promise<Uint8Array> {
  const words = laid.pages.flatMap((p) => p.pieces).filter((p) => p.t === "text");
  const faces = await Faces.load(
    words.map((w) => w.font),
    load,
  );
  const doc = await PDFDocument.create();
  doc.registerFontkit(kit as unknown as Parameters<typeof doc.registerFontkit>[0]);
  const name = person.name || "Resume";
  doc.setTitle(person.name ? `${name}, resume` : name, { showInWindowTitleBar: true });
  doc.setAuthor(name);
  doc.setCreator("Arture");
  doc.setProducer("Arture");
  const fonts = new Map<FontId, PDFFont>();
  const used = new Set(words.flatMap((w) => faces.split(w.text, w.font).map((s) => s.font)));
  for (const id of used) {
    if (id) fonts.set(id, await doc.embedFont(faces.files.get(id)!, { subset: true }));
  }
  for (const { pieces } of laid.pages) {
    const page = doc.addPage([laid.w, laid.h]);
    for (const p of pieces) {
      if (p.t === "text") write(page, p, laid.h, faces, fonts);
      else box(page, p, laid.h);
    }
  }
  return doc.save();
}

function box(page: PDFPage, { x, y, w, h, color, round }: Exclude<Piece, Words>, high: number) {
  const ink = rgb(...rgbOf(color));
  if (round) page.drawCircle({ x: x + w / 2, y: high - y - h / 2, size: round, color: ink });
  else page.drawRectangle({ x, y: high - y - h, width: w, height: h, color: ink });
}

function write(page: PDFPage, w: Words, high: number, faces: Faces, fonts: Map<FontId, PDFFont>) {
  let x = w.x;
  for (const { font: id, text } of faces.split(w.text, w.font)) {
    const font = id && fonts.get(id);
    if (font) {
      const { glyphs, positions } = faces.font(id).layout(text);
      const k = 1000 / faces.font(id).unitsPerEm;
      const codes = font.encodeText(text).asString();
      // the room between two letters where it is not the usual one
      const parts = PDFArray.withContext(page.doc.context);
      let run = "";
      glyphs.forEach((g, i) => {
        run += codes.slice(i * 4, i * 4 + 4);
        const off = (g.advanceWidth - positions[i]!.xAdvance) * k;
        if (Math.abs(off) < 0.5) return;
        parts.push(PDFHexString.of(run));
        parts.push(PDFNumber.of(Math.round(off * 10) / 10));
        run = "";
      });
      if (run) parts.push(PDFHexString.of(run));
      const key = page.node.newFontDictionary(font.name, font.ref);
      page.pushOperators(
        pushGraphicsState(),
        beginText(),
        setFillingRgbColor(...rgbOf(w.color)),
        setFontAndSize(key, w.size),
        setCharacterSpacing(w.track ?? 0),
        setTextMatrix(1, 0, 0, 1, x, high - w.y),
        PDFOperator.of(PDFOperatorNames.ShowTextAdjusted, [parts]),
        endText(),
        popGraphicsState(),
      );
    }
    x += faces.measure(text, w.font, w.size) + (w.track ?? 0) * text.length;
  }
  if (!w.link) return;
  const { context } = page.doc;
  const area = [w.x, high - w.y - w.size * 0.25, w.x + w.w, high - w.y + w.size * 0.8];
  const note = context.obj({
    Type: "Annot",
    Subtype: "Link",
    Rect: area,
    Border: [0, 0, 0],
    A: { Type: "Action", S: "URI", URI: PDFString.of(w.link) },
  });
  page.node.addAnnot(context.register(note));
}
