import type { TextRun } from "@arture/schema";
import { Editor } from "@tiptap/core";
import Document from "@tiptap/extension-document";
import Paragraph from "@tiptap/extension-paragraph";
import Text from "@tiptap/extension-text";
import { UndoRedo } from "@tiptap/extensions";
import { activeText } from "./active";
import { docToRuns, runsToDoc } from "./doc";
import { RunStyle } from "./extension";

// the rich text editor itself: a separate download, fetched when text is edited
export function openRich(
  element: HTMLElement,
  runs: readonly TextRun[],
  all: boolean,
  onUpdate: () => void,
) {
  const editor = new Editor({
    element,
    extensions: [Document, Paragraph, Text, RunStyle, UndoRedo],
    content: runsToDoc(runs),
    editorProps: {
      attributes: { "aria-label": "Edit text", class: "outline-none", spellcheck: "true" },
    },
  });
  // a text range, not the whole document, so typing over it keeps the run style
  const end = editor.state.doc.content.size - 1;
  editor
    .chain()
    .focus()
    .setTextSelection(all ? { from: 1, to: end } : end)
    .run();
  // the command above waits a frame, and a key pressed in it would go to the canvas
  editor.view.focus();
  activeText.set(editor);
  editor.on("update", onUpdate);
  return {
    runs: (base: TextRun) => docToRuns(editor.getJSON(), base),
    destroy() {
      activeText.set(null);
      editor.destroy();
    },
  };
}
