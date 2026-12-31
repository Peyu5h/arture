import type { Sheet } from "@arture/sheet";
import type { Opened } from "@arture/sheet/xlsx";
import * as Y from "yjs";
import { download, safeName } from "@/editor/export/files";
import { localDocs } from "@/lib/local-docs";
import type { Session } from "../session";
import type { FromFile, Kept, ToFile } from "./protocol";

// files are read and written beside the page, which stays usable meanwhile
function run(m: ToFile): Promise<Exclude<FromFile, { kind: "failed" }>> {
  const worker = new Worker(new URL("./file.worker.ts", import.meta.url), { type: "module" });
  return new Promise<Exclude<FromFile, { kind: "failed" }>>((resolve, reject) => {
    worker.onmessage = (e: MessageEvent<FromFile>) =>
      e.data.kind === "failed" ? reject(new Error(e.data.error)) : resolve(e.data);
    worker.onerror = () => reject(new Error("It stopped early. The file may be too large."));
    worker.postMessage(m, m.kind === "open" ? [m.bytes] : [m.doc.buffer]);
  }).finally(() => worker.terminate());
}

export async function openFile(file: File, into: Y.Doc) {
  const m = await run({ kind: "open", name: file.name, bytes: await file.arrayBuffer() });
  if (m.kind !== "opened") throw new Error("It could not be read.");
  Y.applyUpdate(into, m.doc, "file");
  return { results: m.results, told: m.told };
}

const list = new Intl.ListFormat("en");
// what somebody has to know about a file that did not come through whole
export function missing({ frozen, lost }: Opened): string | null {
  const parts = [
    lost.length && `Left out: ${list.format(lost)}.`,
    frozen &&
      `${frozen === 1 ? "One formula" : `${frozen} formulas`} could not be kept, only the result.`,
  ].filter(Boolean);
  return parts.length ? parts.join(" ") : null;
}

const kept = (s: Session, of: (sheet: Sheet) => Kept[number][1]): Kept =>
  s.book.sheets.map((sheet) => [sheet.id, of(sheet)]);
const TYPES = {
  xlsx: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  csv: "text/csv",
};
export async function saveAs(s: Session, as: "xlsx" | "csv") {
  s.editing.finish();
  await s.calc.idle();
  const m = await run({
    kind: "save",
    as,
    doc: Y.encodeStateAsUpdate(s.ydoc),
    sheet: s.sheet.id,
    results: kept(s, (sheet) => [...sheet.results]),
    spills: kept(s, (sheet) => [...sheet.spills]),
  });
  if (m.kind !== "saved") throw new Error("It could not be written.");
  const title = safeName(localDocs.get(s.id)?.title ?? "Sheet");
  // a list holds one sheet, so it says which when there are more
  const one = as === "csv" && s.book.sheets.length > 1;
  const name = `${title}${one ? ` ${safeName(s.sheet.name)}` : ""}.${as}`;
  await download([{ name, blob: new Blob([m.bytes as BlobPart], { type: TYPES[as] }) }], name);
  return name;
}
