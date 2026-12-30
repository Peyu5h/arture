import { Book, lay, readCsv, type Sheet, writeCsv } from "@arture/sheet";
import { readXlsx, writeXlsx } from "@arture/sheet/xlsx";
import * as Y from "yjs";
import type { FromFile, Kept, ToFile } from "./protocol";

// a list saved by an older program is not in utf-8, which shows as bytes that cannot be in it
function textOf(bytes: ArrayBuffer): string {
  const [a, b] = new Uint8Array(bytes);
  if (a === 0xff && b === 0xfe) return new TextDecoder("utf-16le").decode(bytes);
  if (a === 0xfe && b === 0xff) return new TextDecoder("utf-16be").decode(bytes);
  try {
    return new TextDecoder("utf-8", { fatal: true }).decode(bytes);
  } catch {
    return new TextDecoder("windows-1252").decode(bytes);
  }
}

function open({ name, bytes }: Extract<ToFile, { kind: "open" }>): FromFile {
  const doc = new Y.Doc();
  const book = new Book(doc);
  const [, plain = name, kind = ""] = /^(.*)\.(\w+)$/.exec(name) ?? [];
  let told = { frozen: 0, lost: [] as string[] };
  if (/^(csv|tsv|txt)$/i.test(kind)) {
    const rows = readCsv(textOf(bytes), kind.toLowerCase() === "tsv" ? "\t" : undefined);
    const sheet = book.sheet(book.addSheet(plain))!;
    lay(book, sheet, 0, 0, rows);
  } else told = readXlsx(new Uint8Array(bytes), book);
  const results: Kept = book.sheets.map((s) => [s.id, [...s.results]]);
  return { kind: "opened", doc: Y.encodeStateAsUpdate(doc), results, told };
}

function* lines(s: Sheet): Iterable<string[]> {
  const { rows, cols } = s.used;
  for (let r = 0; r < rows; r++) yield Array.from({ length: cols }, (_, c) => s.text(r, c));
}
function save(m: Extract<ToFile, { kind: "save" }>): FromFile {
  const doc = new Y.Doc();
  const book = new Book(doc);
  Y.applyUpdate(doc, m.doc);
  for (const [id, all] of m.results) for (const [k, v] of all) book.sheet(id)?.results.set(k, v);
  for (const [id, all] of m.spills) for (const [k, v] of all) book.sheet(id)?.spills.set(k, v);
  if (m.as === "xlsx") return { kind: "saved", bytes: writeXlsx(book) };
  // the mark at the start tells excel that it is utf-8
  const text = `\uFEFF${writeCsv(lines(book.sheet(m.sheet)!))}`;
  return { kind: "saved", bytes: new TextEncoder().encode(text) };
}

addEventListener("message", (e: MessageEvent<ToFile>) => {
  let m: FromFile;
  try {
    m = e.data.kind === "open" ? open(e.data) : save(e.data);
  } catch (error) {
    m = { kind: "failed", error: error instanceof Error ? error.message : String(error) };
  }
  postMessage(m);
});
