/// <reference path="./fontkit.d.ts" />
import { create, type Font } from "fontkit";
import type { FontId } from "../fonts";
import type { Measure } from "../layout";

export type Load = (id: FontId) => Promise<Uint8Array>;
// letters a font has not got are drawn by the one that has the most
export const spare = (id: FontId): FontId => (/-[678]00$/.test(id) ? "inter-600" : "inter-400");

export class Faces {
  private open = new Map<FontId, Font>();
  constructor(readonly files: ReadonlyMap<FontId, Uint8Array>) {}
  static async load(ids: Iterable<FontId>, load: Load) {
    const all = new Set([...ids].flatMap((id) => [id, spare(id)]));
    return new Faces(
      new Map(await Promise.all([...all].map(async (id) => [id, await load(id)] as const))),
    );
  }
  font(id: FontId): Font {
    let f = this.open.get(id);
    if (!f) {
      const file = this.files.get(id);
      if (!file) throw new Error(`no file for the font ${id}`);
      f = create(file);
      this.open.set(id, f);
    }
    return f;
  }
  // a text in pieces that one font can draw each. null for letters that none has
  split(text: string, id: FontId) {
    const out: { font: FontId | null; text: string }[] = [];
    const has = (f: FontId, ch: string) => this.font(f).hasGlyphForCodePoint(ch.codePointAt(0)!);
    for (const ch of text) {
      const font = has(id, ch) ? id : has(spare(id), ch) ? spare(id) : null;
      const last = out.at(-1);
      if (last?.font === font) last.text += ch;
      else out.push({ font, text: ch });
    }
    return out;
  }
  // as a browser measures it
  measure: Measure = (text, id, size) =>
    this.split(text, id).reduce((n, { font, text: t }) => {
      if (!font) return n + t.length * size * 0.6;
      const f = this.font(font);
      const run = f.layout(t).positions.reduce((w, p) => w + p.xAdvance, 0);
      return n + (run * size) / f.unitsPerEm;
    }, 0);
}
