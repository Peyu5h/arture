import { type PDFContext, PDFDict, PDFName, type PDFPage, type PDFRef } from "@cantoo/pdf-lib";
import { type Op, read, scan } from "./content";
import { bytesOf, formOf, pageBytes, RESOURCES, XOBJECT } from "./page";

// a string of a page by its number in drawing order, and the room it took, in thousandths of its
// size. the room is kept, since the string after it may be placed from its end
export type Gone = readonly [string: number, room: number];

const SHOWS = new Set(["Tj", "TJ", "'", '"']);
// how a stream is packed, which is said anew for a new one
const PACKING = new Set(["Filter", "DecodeParms", "Length"].map((k) => PDFName.of(k)));
// a drawing can name itself in a broken file
const DEEPEST = 20;
const LATIN = new TextEncoder();

export class Mismatch extends Error {}

// the same move to where the next string starts, with nothing drawn
function hollow(bytes: Uint8Array, op: Op, room: number) {
  const [word, letter] = op.args;
  const spacing =
    op.name === '"' && word && letter ? `${read(bytes, word)} Tw ${read(bytes, letter)} Tc ` : "";
  const line = op.name === "Tj" || op.name === "TJ" ? "" : "T* ";
  return `${spacing}${line}[${-room}] TJ`;
}

function splice(bytes: Uint8Array, edits: { op: Op; by: string }[]) {
  const parts: Uint8Array[] = [];
  let at = 0;
  for (const { op, by } of edits) {
    parts.push(bytes.subarray(at, op.from), LATIN.encode(by));
    at = op.to;
  }
  parts.push(bytes.subarray(at));
  const out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0));
  let to = 0;
  for (const p of parts) {
    out.set(p, to);
    to += p.length;
  }
  return out;
}

// one pass over a page and the drawings it uses, counting strings the way they are drawn
class Pass {
  private next = 0;
  private depth = 0;

  constructor(
    private context: PDFContext,
    private gone: ReadonlyMap<number, number>,
  ) {}

  get strings() {
    return this.next;
  }

  // the content without the strings that are gone, or null when none of them was in it
  content(bytes: Uint8Array, resources: PDFDict | undefined) {
    const edits: { op: Op; by: string }[] = [];
    const copies = new Map<PDFName, PDFRef>();
    for (const op of scan(bytes)) {
      if (SHOWS.has(op.name)) {
        const room = this.gone.get(this.next++);
        if (room !== undefined) edits.push({ op, by: hollow(bytes, op, room) });
        continue;
      }
      if (op.name !== "Do" || !op.args[0]) continue;
      const copy = this.drawing(read(bytes, op.args[0]).slice(1), resources);
      if (!copy) continue;
      const name = `Arture${copy.objectNumber}`;
      copies.set(PDFName.of(name), copy);
      edits.push({ op, by: `/${name} Do` });
    }
    if (!edits.length) return null;
    return { bytes: splice(bytes, edits), resources: this.extended(resources, copies) };
  }

  // a drawing used from a page may hold strings as well. it is copied before it changes, as other
  // pages may use it too
  private drawing(name: string, resources: PDFDict | undefined) {
    const form = formOf(name, resources);
    if (!form || this.depth === DEEPEST) return null;
    this.depth++;
    const own = form.dict.lookupMaybe(RESOURCES, PDFDict) ?? resources;
    const done = this.content(bytesOf(form), own);
    this.depth--;
    if (!done) return null;
    const copy = this.context.flateStream(done.bytes);
    for (const [key, value] of form.dict.entries())
      if (!PACKING.has(key)) copy.dict.set(key, value);
    if (done.resources) copy.dict.set(RESOURCES, done.resources);
    return this.context.register(copy);
  }

  private extended(resources: PDFDict | undefined, copies: ReadonlyMap<PDFName, PDFRef>) {
    if (!copies.size) return resources;
    const out = resources?.clone() ?? this.context.obj({});
    const xobjects = out.lookupMaybe(XOBJECT, PDFDict)?.clone() ?? this.context.obj({});
    for (const [name, ref] of copies) xobjects.set(name, ref);
    out.set(XOBJECT, xobjects);
    return out;
  }
}

// takes strings out of a page for good. the count must be the one the page was read with, since a
// page that reads differently here could lose the wrong words
export function strip(page: PDFPage, gone: readonly Gone[], strings: number) {
  if (!gone.length) return;
  const { context } = page.doc;
  const pass = new Pass(context, new Map(gone));
  const done = pass.content(pageBytes(page), page.node.Resources());
  if (pass.strings !== strings) throw new Mismatch(`${pass.strings} strings, not ${strings}`);
  if (!done) return;
  page.node.set(PDFName.of("Contents"), context.register(context.flateStream(done.bytes)));
  if (done.resources) page.node.set(RESOURCES, done.resources);
}
