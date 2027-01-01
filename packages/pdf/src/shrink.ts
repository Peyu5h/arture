import {
  decodePDFRawStream,
  PDFArray,
  PDFBool,
  PDFDict,
  type PDFDocument,
  PDFName,
  PDFNumber,
  PDFRawStream,
  PDFStream,
} from "@cantoo/pdf-lib";

// a picture of a file: as it is packed, or its px as red, green and blue
export type Shot = { w: number; h: number } & ({ jpeg: Uint8Array } | { rgb: Uint8Array });
// makes it smaller the way the browser can; null where it cannot be read
export type Repack = (shot: Shot) => Promise<{ bytes: Uint8Array; w: number; h: number } | null>;

// fewer px are not worth the loss
const SMALL = 120 * 120;
// the new one has to be this much lighter to be taken
const LIGHTER = 0.9;
const name = (s: string) => PDFName.of(s);
const FILTER = name("Filter");
const PARMS = name("DecodeParms");

const numberOf = (d: PDFDict | undefined, key: string, or = 0) =>
  d?.lookupMaybe(name(key), PDFNumber)?.asNumber() ?? or;

// how many colours a px has, for the kinds a jpeg can stand in for
function colours(dict: PDFDict) {
  const space = dict.lookup(name("ColorSpace"));
  if (space === name("DeviceRGB")) return 3;
  if (space === name("DeviceGray")) return 1;
  if (!(space instanceof PDFArray)) return 0;
  const kind = space.lookup(0);
  if (kind === name("CalRGB")) return 3;
  if (kind !== name("ICCBased")) return 0;
  return numberOf(space.lookupMaybe(1, PDFStream)?.dict, "N");
}

// rows packed by what differs from the px before and above, as a png has them
function unfiltered(data: Uint8Array, row: number, bpp: number, h: number) {
  const out = new Uint8Array(row * h);
  for (let y = 0, at = 0; y < h; y++) {
    const how = data[at++];
    const to = y * row;
    for (let i = 0; i < row; i++) {
      const a = i < bpp ? 0 : out[to + i - bpp]!;
      const b = y ? out[to + i - row]! : 0;
      const c = y && i >= bpp ? out[to + i - row - bpp]! : 0;
      const p = a + b - c;
      const [pa, pb, pc] = [Math.abs(p - a), Math.abs(p - b), Math.abs(p - c)];
      const near = pa <= pb && pa <= pc ? a : pb <= pc ? b : c;
      const add = [0, a, b, (a + b) >> 1, near][how ?? 0] ?? 0;
      out[to + i] = data[at++]! + add;
    }
  }
  return out;
}

function shotOf(o: PDFRawStream): Shot | null {
  const { dict } = o;
  const [w, h] = [numberOf(dict, "Width"), numberOf(dict, "Height")];
  const n = colours(dict);
  const odd = dict.has(name("Decode")) || dict.has(name("Mask"));
  const mask = dict.lookup(name("ImageMask")) === PDFBool.True;
  if (w * h < SMALL || odd || mask || (n !== 1 && n !== 3)) return null;
  if (numberOf(dict, "BitsPerComponent", 8) !== 8) return null;
  const filter = dict.lookup(FILTER);
  if (filter === name("DCTDecode")) return { w, h, jpeg: o.contents };
  if (filter !== name("FlateDecode")) return null;
  const parms = dict.lookupMaybe(PARMS, PDFDict);
  const kind = numberOf(parms, "Predictor", 1);
  if (kind !== 1 && kind < 10) return null;
  const data = decodePDFRawStream(o).decode();
  const px = kind === 1 ? data : unfiltered(data, w * n, n, h);
  if (px.length < w * h * n) return null;
  if (n === 3) return { w, h, rgb: px };
  const rgb = new Uint8Array(w * h * 3);
  for (let i = 0; i < w * h; i++) rgb.fill(px[i]!, i * 3, i * 3 + 3);
  return { w, h, rgb };
}

// packs the pictures of a file anew, each no finer than a screen or a printer at home can show
export async function shrink(doc: PDFDocument, repack: Repack) {
  const { context } = doc;
  for (const [ref, o] of context.enumerateIndirectObjects()) {
    if (!(o instanceof PDFRawStream) || o.dict.get(name("Subtype")) !== name("Image")) continue;
    const shot = shotOf(o);
    const made = shot && (await repack(shot));
    if (!made || made.bytes.length > o.contents.length * LIGHTER) continue;
    const dict = o.dict.clone(context);
    dict.delete(PARMS);
    dict.set(FILTER, name("DCTDecode"));
    const now = { Width: made.w, Height: made.h, Length: made.bytes.length };
    for (const [key, v] of Object.entries(now)) dict.set(name(key), PDFNumber.of(v));
    // the browser gives three colours back, also for a grey one
    if (colours(o.dict) !== 3) dict.set(name("ColorSpace"), name("DeviceRGB"));
    context.assign(ref, PDFRawStream.of(dict, made.bytes));
  }
}
