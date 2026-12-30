import { PDFDict, PDFName, type PDFPage } from "@cantoo/pdf-lib";
import { read, scan } from "./content";
import { bytesOf, formOf, pageBytes, RESOURCES, XOBJECT } from "./page";

// the drawings and pictures a content uses by name. a drawing without a list of its own uses its
// page's
function named(bytes: Uint8Array, resources: PDFDict, into = new Set<string>()) {
  for (const op of scan(bytes)) {
    if (op.name !== "Do" || !op.args[0]) continue;
    const name = read(bytes, op.args[0]).slice(1);
    if (into.has(name)) continue;
    into.add(name);
    const form = formOf(name, resources);
    if (form && !form.dict.has(RESOURCES)) named(bytesOf(form), resources, into);
  }
  return into;
}

// pages often share one list of all pictures in the file. this leaves a page only those it shows
export function prune(page: PDFPage) {
  const resources = page.node.Resources();
  const all = resources?.lookupMaybe(XOBJECT, PDFDict);
  if (!resources || !all) return;
  const used = new Set([...named(pageBytes(page), resources)].map((n) => PDFName.of(n)));
  const [own, kept] = [resources.clone(), all.clone()];
  for (const key of all.keys()) if (!used.has(key)) kept.delete(key);
  own.set(XOBJECT, kept);
  page.node.set(RESOURCES, own);
}
