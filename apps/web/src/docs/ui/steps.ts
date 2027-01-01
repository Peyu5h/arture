import type { Editor } from "@tiptap/core";
import { yUndoPluginKey } from "@tiptap/y-tiptap";
import type { Steps } from "@/components/editor-header";

// the two arrows go back to the text, where the change is
export function stepsOf(editor: Editor): Steps {
  const stack = (which: "undoStack" | "redoStack") =>
    yUndoPluginKey.getState(editor.state)?.undoManager[which].length ?? 0;
  const steps = yUndoPluginKey.getState(editor.state)?.undoManager;
  return {
    subscribe: (l) => {
      editor.on("transaction", l);
      // the look of the page changes without one
      steps?.on("stack-item-added", l);
      steps?.on("stack-item-popped", l);
      return () => {
        editor.off("transaction", l);
        steps?.off("stack-item-added", l);
        steps?.off("stack-item-popped", l);
      };
    },
    getVersion: () => stack("undoStack") * 1e4 + stack("redoStack"),
    canUndo: () => stack("undoStack") > 0,
    canRedo: () => stack("redoStack") > 0,
    undo: () => void editor.chain().undo().focus().run(),
    redo: () => void editor.chain().redo().focus().run(),
  };
}
