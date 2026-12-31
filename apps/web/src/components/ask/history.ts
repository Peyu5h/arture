import type { UndoManager } from "yjs";
import type { Steps } from "./rewind";

// what the conversation knows of the steps of a file: the newest is a mark to go back to
export type FileSteps = Steps & {
  undo: () => void;
  redo: () => void;
  canUndo: () => boolean;
  canRedo: () => boolean;
};

export function stepsOf(manager: UndoManager): FileSteps {
  const top = () => manager.undoStack.at(-1) ?? null;
  const canRestore = (mark: unknown) =>
    top() !== mark && (mark === null || (manager.undoStack as unknown[]).includes(mark));
  return {
    mark: top,
    canRestore,
    restore(mark) {
      while (canRestore(mark)) manager.undo();
    },
    undo: () => void manager.undo(),
    redo: () => void manager.redo(),
    canUndo: () => manager.undoStack.length > 0,
    canRedo: () => manager.redoStack.length > 0,
  };
}
