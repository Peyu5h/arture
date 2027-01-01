import type { Editor } from "@tiptap/core";
import { yXmlFragmentToProsemirrorJSON } from "@tiptap/y-tiptap";
import type { Doc } from "yjs";
import { localDocs, UNTITLED_DOC } from "@/lib/local-docs";
import { openMarkdown } from "../convert/markdown";
import type { Page } from "../session";
import { FIELD } from "../session";
import type { StartId } from "../starts";
import { joinStep, replaceAll } from "./replace";

// an empty page becomes a filled one, and takes its name if it has none yet
export async function fill(id: string, editor: Editor, page: Page, what: string) {
  const start = await pageOf(what);
  // it may have been written on while the text was fetched
  if (!start || editor.isDestroyed || !editor.isEmpty) return false;
  replaceAll(editor, start.blocks);
  if ((localDocs.get(id)?.title ?? UNTITLED_DOC) === UNTITLED_DOC)
    localDocs.update(id, { title: start.title ?? UNTITLED_DOC });
  const { COVERS, LOOK_OF } = await import("../starters");
  const cover = Object.hasOwn(COVERS, what) ? COVERS[what] : undefined;
  joinStep(editor.state);
  if (cover) page.setCover({ src: `/assets/videos/${cover[0]}.webp`, y: cover[1] });
  if (LOOK_OF[what]) page.setLook(LOOK_OF[what]);
  return true;
}

async function pageOf(id: string) {
  const { STARTS } = await import("../starts");
  if (Object.hasOwn(STARTS, id)) return STARTS[id as StartId];
  const { PAGES } = await import("../starters");
  return Object.hasOwn(PAGES, id) ? openMarkdown(PAGES[id]!) : undefined;
}

// the text as it was then. comments stay with the words that are still there
export const restore = (editor: Editor, was: Doc) =>
  replaceAll(editor, yXmlFragmentToProsemirrorJSON(was.getXmlFragment(FIELD)).content ?? []);
