// the parts of fontkit 3 used here; the package ships no types
declare module "fontkit" {
  export interface Font {
    unitsPerEm: number;
    hasGlyphForCodePoint(codePoint: number): boolean;
    layout(text: string): { glyphs: { advanceWidth: number }[]; positions: { xAdvance: number }[] };
    createSubset(): { encode(): Uint8Array };
  }
  export function create(buffer: Uint8Array): Font;
}
