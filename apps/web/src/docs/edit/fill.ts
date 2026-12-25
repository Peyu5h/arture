import type { Editor } from "@tiptap/core";
import { localDocs, UNTITLED_DOC } from "@/lib/local-docs";
import type { StartId } from "../starts";
import { replaceAll } from "./replace";

// an empty page becomes a filled one, and takes its name if it has none yet
export async function fill(id: string, editor: Editor, what: string) {
  const { STARTS } = await import("../starts");
  const start = STARTS[what as StartId];
  // it may have been written on while the text was fetched
  if (!start || editor.isDestroyed || !editor.isEmpty) return;
  replaceAll(editor, start.blocks);
  if ((localDocs.get(id)?.title ?? UNTITLED_DOC) === UNTITLED_DOC)
    localDocs.update(id, { title: start.title });
}
