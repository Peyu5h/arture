import {
  type DesignId,
  FONTS,
  type FontId,
  fontFile,
  fontName,
  fontsOf,
  type Measure,
} from "@arture/resume";

const loading = new Map<FontId, Promise<unknown>>();
// letters a design has not got come from this one, as they do in the pdf
const spare = (id: FontId): FontId => (/-[678]00$/.test(id) ? "inter-600" : "inter-400");
export const family = (id: FontId) => `"${fontName(id)}", "${fontName(spare(id))}", sans-serif`;

function load(id: FontId) {
  let f = loading.get(id);
  if (!f) {
    const face = new FontFace(fontName(id), `url(${fontFile(id)})`, { weight: "400" });
    f = face.load().then((ready) => document.fonts.add(ready));
    // asked for again the next time
    f.catch(() => loading.delete(id));
    loading.set(id, f);
  }
  return f;
}
export const loadDesign = (design: DesignId) =>
  Promise.all([...new Set(fontsOf(design).flatMap((id) => [id, spare(id)]))].map(load));
export const ALL_FONTS = Object.keys(FONTS) as FontId[];

const SIZE = 100;
const widths = new Map<string, number>();
let pen: CanvasRenderingContext2D | null = null;
// how wide words are, from the fonts of the browser
export const measure: Measure = (text, font, size) => {
  const key = `${font}|${text}`;
  let w = widths.get(key);
  if (w === undefined) {
    pen ??= document.createElement("canvas").getContext("2d")!;
    pen.font = `${SIZE}px ${family(font)}`;
    w = pen.measureText(text).width / SIZE;
    if (widths.size > 20_000) widths.clear();
    widths.set(key, w);
  }
  return w * size;
};
