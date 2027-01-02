// the parts of fontkit 3 the pdf exporter uses; the package ships no types
declare module "fontkit/core" {
  export interface Path {
    scale(x: number, y?: number): Path;
    translate(x: number, y: number): Path;
    transform(a: number, b: number, c: number, d: number, e: number, f: number): Path;
    toSVG(): string;
  }
  export interface Glyph {
    path: Path;
  }
  export interface Font {
    unitsPerEm: number;
    hasGlyphForCodePoint(codePoint: number): boolean;
    variationAxes: Record<string, { min: number; max: number; default: number }>;
    layout(text: string): {
      glyphs: Glyph[];
      positions: { xAdvance: number; yAdvance: number; xOffset: number; yOffset: number }[];
    };
    getVariation(settings: Record<string, number>): Font;
  }
  export function create(buffer: Uint8Array): Font;
  export function registerFormat(format: unknown): void;
  export function registerShaper(shaper: unknown): void;
}
declare module "fontkit/formats/WOFF2Font" {
  export const WOFF2Font: unknown;
}
declare module "fontkit/shapers/ArabicShaper" {
  export const ArabicShaper: unknown;
}
declare module "fontkit/shapers/HebrewShaper" {
  export const HebrewShaper: unknown;
}
declare module "fontkit/shapers/IndicShaper" {
  export const IndicShaper: unknown;
}
declare module "fontkit/shapers/ThaiShaper" {
  export const ThaiShaper: unknown;
}
declare module "fontkit/shapers/UniversalShaper" {
  export const UniversalShaper: unknown;
}
