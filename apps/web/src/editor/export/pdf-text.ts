import { create, type Font, registerFormat, registerShaper } from "fontkit/core";
import { WOFF2Font } from "fontkit/formats/WOFF2Font";
import { ArabicShaper } from "fontkit/shapers/ArabicShaper";
import { HebrewShaper } from "fontkit/shapers/HebrewShaper";
import { IndicShaper } from "fontkit/shapers/IndicShaper";
import { ThaiShaper } from "fontkit/shapers/ThaiShaper";
import { UniversalShaper } from "fontkit/shapers/UniversalShaper";
import { type FontFile, fallbackFiles, fontFiles, isOurs } from "@/lib/font-files";

registerFormat(WOFF2Font);
// core ships only the default shaper; other scripts need joining, reordering and conjuncts
for (const s of [UniversalShaper, IndicShaper, ArabicShaper, HebrewShaper, ThaiShaper])
  registerShaper(s);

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

function variant(src: FontFile, weight: number) {
  const key = `${src.url}|${weight}`;
  let f = faces.get(key);
  if (!f) {
    f = file(src.url).then((font) => {
      const axis = font?.variationAxes.wght;
      if (!font || !axis || !src.weight.includes(" ")) return font;
      return font.getVariation({ wght: Math.min(axis.max, Math.max(axis.min, weight)) });
    });
    faces.set(key, f);
  }
  return f;
}

// the fonts that draw a run: its own files, then the fallbacks for what they lack
export async function fonts(family: string, weight: number, italic: boolean, text: string) {
  const srcs = [...fontFiles(family, weight, italic, text), ...fallbackFiles(text)];
  const all = await Promise.all(srcs.map((s) => variant(s, weight)));
  return all.filter((f): f is Font => !!f);
}

// a family we ship outlines for; others are rasterised
export const outlined = isOurs;

// consecutive characters drawn by the same font; marks and joiners stay with what came before
function pieces(chain: Font[], text: string) {
  const out: { font: Font; text: string }[] = [];
  for (const ch of text) {
    const cp = ch.codePointAt(0)!;
    const last = out[out.length - 1];
    const join = /\p{M}|\u200c|\u200d/u.test(ch);
    const font =
      join && last?.font.hasGlyphForCodePoint(cp)
        ? last.font
        : (chain.find((f) => f.hasGlyphForCodePoint(cp)) ?? chain[0]!);
    if (last && last.font === font) last.text += ch;
    else out.push({ font, text: ch });
  }
  return out;
}

// svg path data for a run of text with its baseline at y, in y-down page units
export function outline(
  chain: Font[],
  text: string,
  o: { x: number; y: number; size: number; spacing: number; italic: boolean },
) {
  let x = o.x;
  let d = "";
  for (const piece of pieces(chain, text)) {
    const k = o.size / piece.font.unitsPerEm;
    const run = piece.font.layout(piece.text);
    run.glyphs.forEach((g, i) => {
      const p = run.positions[i]!;
      let path = g.path.scale(k, -k);
      // without an italic file, slant like the browser's synthetic oblique
      if (o.italic) path = path.transform(1, 0, -0.2, 1, 0, 0);
      d += path.translate(x + p.xOffset * k, o.y - p.yOffset * k).toSVG();
      x += p.xAdvance * k + o.spacing;
    });
  }
  return d;
}
