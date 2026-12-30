import { PDFDocument, StandardFonts } from "@cantoo/pdf-lib";
import { create, registerFormat } from "fontkit/core";
import { TTFFont } from "fontkit/formats/TTFFont";
import { getDocument, OPS } from "pdfjs-dist/legacy/build/pdf.mjs";
import { expect, it } from "vitest";
import { refont } from "../src";
import { FONTS } from "./read";

registerFormat(TTFFont);

type Glyph = { unicode: string; fontChar: string };

async function fontOf(text: string) {
  const doc = await PDFDocument.create();
  doc.addPage().drawText(text, { font: await doc.embedFont(StandardFonts.Helvetica) });
  const file = await getDocument({
    data: await doc.save(),
    verbosity: 0,
    fontExtraProperties: true,
    standardFontDataUrl: FONTS,
  }).promise;
  const page = await file.getPage(1);
  const list = await page.getOperatorList();
  const args = (op: number) => list.argsArray[list.fnArray.indexOf(op)];
  const glyphs = (args(OPS.showText)[0] as (Glyph | number)[]).filter((g) => typeof g !== "number");
  const { data } = page.commonObjs.get(args(OPS.setFont)[0]) as { data: Uint8Array };
  return { data, letters: new Map(glyphs.map((g) => [g.unicode, g.fontChar])) };
}

type Made = {
  hasGlyphForCodePoint(c: number): boolean;
  layout(t: string): { positions: { xAdvance: number }[] };
  unitsPerEm: number;
};
const wide = (font: Made, c: string) => font.layout(c).positions[0]!.xAdvance / font.unitsPerEm;

it("puts the letters of a font under their own names, the space too", async () => {
  const { data, letters } = await fontOf("Rent due");
  const made = refont(data, { seen: letters.set("\u00df\u00df", letters.get("R")!), space: 278 })!;
  const font = create(made.data) as unknown as Made;
  for (const c of "Rent due") {
    expect(made.letters).toContain(c);
    expect(font.hasGlyphForCodePoint(c.codePointAt(0)!)).toBe(true);
  }
  // as wide as helvetica says
  expect(wide(font, "R")).toBeCloseTo(0.722, 2);
  expect(wide(font, " ")).toBeCloseTo(0.278, 2);
  expect(made.letters).not.toMatch(/[\ue000-\uf8ff]/);
});

it("takes a letter the font has under another name", async () => {
  const { data, letters } = await fontOf("Rent");
  const made = refont(data, { seen: new Map([["\u0420", letters.get("R")!]]) })!;
  const font = create(made.data) as unknown as Made;
  expect(wide(font, "\u0420")).toBeCloseTo(0.722, 2);
});

it("has nothing to give without a character map", () => {
  expect(refont(new Uint8Array(12), { seen: new Map() })).toBeNull();
});
