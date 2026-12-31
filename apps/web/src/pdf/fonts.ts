import { type Letters, refont } from "@arture/pdf";
import type { PDFPageProxy } from "pdfjs-dist";
import type * as Y from "yjs";
import { z } from "zod";
import { bringFont, broughtName, type Like, likeOf } from "@/lib/brought-fonts";
import { ensureFont } from "@/lib/font-catalogue";
import { keepFile, readFile } from "./store";

// what pdf.js knows of a font
type FileFont = {
  name: string;
  data?: Uint8Array;
  isMonospace?: boolean;
  isSerifFont?: boolean;
};

// a run only says that it is italic, never that it is not
export type Face = { font: string; weight: number; italic?: true };

// fonts of the file by their family here: the name of the file each is kept in, and what it is like
const Kept = z.object({
  file: z.string(),
  like: z.object({
    family: z.string(),
    weight: z.union([z.literal(400), z.literal(700)]),
    italic: z.boolean(),
  }),
});
const fontsOf = (ydoc: Y.Doc) => ydoc.getMap<unknown>("fonts");

// makes the fonts that changed lines are written in ready again
export async function bringFonts(doc: string, ydoc: Y.Doc) {
  await Promise.all(
    [...fontsOf(ydoc)].map(async ([family, value]) => {
      const kept = Kept.safeParse(value);
      const font = kept.success && (await readFile(doc, kept.data.file));
      if (font) bringFont(family, font, kept.data.like);
    }),
  );
}

const plainName = (name: string) =>
  name
    .replace(/^[A-Z]{6}\+/, "")
    .replace(/(MT|PS|PSMT)$/, "")
    .replace(/[-,_]/g, " ")
    .replace(/ (Regular|Roman|Normal)$/i, "")
    .trim() || "Font";

function mark(text: string) {
  let h = 0;
  for (const c of text) h = (Math.imul(h, 31) + c.charCodeAt(0)) | 0;
  return (h >>> 0).toString(36);
}

// files often do not say what kind their fonts are, so a name that does goes first
const SANS = /sans|arial|helvet|gothic|grotes|verdana|tahoma|calibri|segoe|roboto|futura/i;
const SERIF =
  /serif|times|roman|nimbusrom|georgia|garamond|cambria|palat|minion|^(cm|lm|sf)[a-z]*\d/i;

// a font of ours that is like one of the file
const like = ({ name, isMonospace, isSerifFont }: FileFont): Like => ({
  family:
    /courier|mono|consol/i.test(name) || isMonospace
      ? "Cousine"
      : !SANS.test(name) && (isSerifFont || SERIF.test(name))
        ? "Tinos"
        : "Arimo",
  weight: /black|heavy|bold|demi|medi\b/i.test(name) ? 700 : 400,
  italic: /ital|obli/i.test(name),
});

// the family that writes like a font of the file. one taken out of the file is kept beside it
export async function faceOf(
  s: { id: string; ydoc: Y.Doc },
  page: PDFPageProxy,
  file: string,
  font: string,
  letters: Letters | undefined,
): Promise<Face> {
  const known = page.commonObjs.get(font) as FileFont;
  const near = like(known);
  const look = { weight: near.weight, ...(near.italic && { italic: true as const }) };
  const family = broughtName(plainName(known.name), mark(file + known.name));
  if (!likeOf(family)) {
    const made = known.data && letters && refont(known.data, letters);
    if (!made) return { font: near.family, ...look };
    const blob = new Blob([made.data], { type: "font/ttf" });
    const name = await keepFile(s.id, blob);
    bringFont(family, blob, near);
    if (!(await ensureFont(family))) return { font: near.family, ...look };
    fontsOf(s.ydoc).set(family, { file: name, like: near });
  }
  return { font: family, ...look };
}
