import type { Editor } from "@tiptap/core";
import { Packer } from "docx";
import type { Doc } from "yjs";
// the session brings yjs along. without it here the bundler parts yjs from the stand-in for
// node's Buffer that docx needs too, and the design editor loads that twice
import { Page } from "../session";
import { toDocx } from "./docx-out";
import { notedIn, partAt } from "./notes";
import { coverShot, shotsFor } from "./shots";

export async function wordFile(title: string, editor: Editor, ydoc: Doc): Promise<Blob> {
  const noted = notedIn(editor.state, ydoc);
  const doc = partAt(
    editor.getJSON(),
    noted.map((n) => n.at),
  );
  const notes = noted.map(({ thread }) =>
    thread.notes.map((n) => ({ by: n.by.name || "Guest", at: new Date(n.at), text: n.text })),
  );
  const page = new Page(ydoc);
  const [shots, cover] = await Promise.all([shotsFor(doc), coverShot(page.cover())]);
  const letter = /-(US|CA|MX|PH)$/i.test(navigator.language);
  return Packer.toBlob(toDocx(title, doc, shots, { letter, cover, notes, look: page.look() }));
}
