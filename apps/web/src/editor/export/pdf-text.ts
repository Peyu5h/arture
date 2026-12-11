import { create, type Font, registerFormat } from "fontkit/core";
import { WOFF2Font } from "fontkit/formats/WOFF2Font";
import { fontFile } from "@/lib/font-catalogue";

registerFormat(WOFF2Font);

const files = new Map<string, Promise<Font | null>>();
const faces = new Map<string, Promise<Font | null>>();

function file(url: string) {
  let f = files.get(url);
  if (!f) {
    f = fetch(url)
      .then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(new Error(String(r.status)))))
      .then((b) => create(new Uint8Array(b)))
      .catch(() => null);
    files.set(url, f);
  }
  return f;
}

// the outline font for a run; null when the family is not one we ship, so the caller rasterises
export function face(family: string, weight: number, italic: boolean) {
  const key = `${family}|${weight}|${italic}`;
  let f = faces.get(key);
  if (!f) {
    const src = fontFile(family, weight, italic);
    f = src
      ? file(src.url).then((font) => {
          const axis = font?.variationAxes.wght;
          if (!font || !axis || !src.weight.includes(" ")) return font;
          return font.getVariation({ wght: Math.min(axis.max, Math.max(axis.min, weight)) });
        })
      : Promise.resolve(null);
    faces.set(key, f);
  }
  return f;
}

// svg path data for a run of text with its baseline at y, in y-down page units
export function outline(
  font: Font,
  text: string,
  o: { x: number; y: number; size: number; spacing: number; italic: boolean },
) {
  const k = o.size / font.unitsPerEm;
  const run = font.layout(text);
  let x = o.x;
  let d = "";
  run.glyphs.forEach((g, i) => {
    const p = run.positions[i]!;
    let path = g.path.scale(k, -k);
    // without an italic file, slant like the browser's synthetic oblique
    if (o.italic) path = path.transform(1, 0, -0.2, 1, 0, 0);
    d += path.translate(x + p.xOffset * k, o.y - p.yOffset * k).toSVG();
    x += p.xAdvance * k + o.spacing;
  });
  return d;
}
