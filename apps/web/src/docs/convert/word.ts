import type { JSONContent } from "@tiptap/core";
import { Packer } from "docx";
import type { Doc } from "yjs";
// the session brings yjs along. without it here the bundler parts yjs from the stand-in for
// node's Buffer that docx needs too, and the design editor loads that twice
import { Page } from "../session";
import { toDocx } from "./docx-out";
import { coverShot, shotsFor } from "./shots";

export async function wordFile(title: string, doc: JSONContent, ydoc: Doc): Promise<Blob> {
  const [shots, cover] = await Promise.all([shotsFor(doc), coverShot(new Page(ydoc).cover())]);
  const letter = /-(US|CA|MX|PH)$/i.test(navigator.language);
  return Packer.toBlob(toDocx(title, doc, shots, { letter, cover }));
}
