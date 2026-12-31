import { Packer } from "docx";
import { toDocx } from "@/docs/convert/docx-out";
import type { PageNode, PdfSession } from "../session";
import { among, flow, rows, toBlocks, toText } from "./flow";
import { wordsLeft } from "./words";

// what the pages say, as a file to write on in
export async function wordsOf(
  s: PdfSession,
  pages: readonly PageNode[],
  format: "docx" | "txt",
  title: string,
) {
  const said = [];
  for (const p of pages) {
    const { page, layers } = await wordsLeft(s, p);
    said.push(layers.flatMap((w) => rows([w])).reduce(among, rows(page)));
  }
  const parts = flow(said);
  if (!parts.length) throw new Error("There are no words on these pages, only pictures of them.");
  if (format === "txt") return new Blob([toText(parts)], { type: "text/plain" });
  const letter = /-(US|CA|MX|PH)$/i.test(navigator.language);
  return Packer.toBlob(toDocx(title, toBlocks(parts), undefined, { letter }));
}
