import { Editor } from "@tiptap/core";
import { Collaboration } from "@tiptap/extension-collaboration";
import { Dropcursor, Gapcursor, Placeholder, Selection } from "@tiptap/extensions";
import type { Doc } from "yjs";
import { content } from "../schema";
import { FIELD } from "../session";
import { Files } from "./files";
import { FindInPage } from "./find";
import { Keys, type Outside } from "./keys";
import { SlashMenu } from "./slash";
import { comments, proposals } from "./slots";

const HINT: Record<string, (level: number) => string> = {
  heading: (level) => `Heading ${level}`,
  picture: () => "Add a caption",
  codeBlock: () => "",
  paragraph: () => "Write, or type / for blocks",
};

export const makeEditor = (element: HTMLElement, ydoc: Doc, outside: Outside) =>
  new Editor({
    element,
    extensions: [
      ...content,
      SlashMenu,
      proposals.extension,
      comments.extension,
      FindInPage,
      Files,
      Keys.configure(outside),
      Placeholder.configure({
        includeChildren: true,
        placeholder: ({ node }) => HINT[node.type.name]?.(node.attrs.level) ?? "",
      }),
      Dropcursor.configure({ class: "doc-drop", color: false, width: 2 }),
      Gapcursor,
      // a selection stays visible while a menu or the link field has the focus
      Selection.configure({ className: "doc-held" }),
      Collaboration.configure({ document: ydoc, field: FIELD }),
    ],
    editorProps: {
      attributes: {
        "aria-label": "Document text",
        "aria-multiline": "true",
        class: "doc-body",
        spellcheck: "true",
      },
      scrollMargin: { top: 80, bottom: 120, left: 0, right: 0 },
      scrollThreshold: { top: 60, bottom: 100, left: 0, right: 0 },
    },
  });
