import * as Y from "yjs";
import { nodesMap } from "./doc-store";

export const LOCAL = "local";
export const AI = "ai";
export const REMOTE = "remote";

type Selection = readonly string[];

export class History {
  readonly manager: Y.UndoManager;
  private grouping = false;

  constructor(
    ydoc: Y.Doc,
    private getSelection: () => Selection,
    private setSelection: (ids: Selection) => void,
    private exists: (id: string) => boolean,
  ) {
    this.manager = new Y.UndoManager(nodesMap(ydoc), {
      trackedOrigins: new Set([LOCAL, AI]),
      captureTimeout: 0,
    });
    this.manager.on("stack-item-added", (e) =>
      e.stackItem.meta.set("selection", this.getSelection()),
    );
    this.manager.on("stack-item-popped", (e) => {
      const sel = (e.stackItem.meta.get("selection") as Selection | undefined) ?? [];
      this.setSelection(sel.filter(this.exists));
    });
  }

  beginGroup() {
    this.manager.stopCapturing();
    this.manager.captureTimeout = Number.MAX_SAFE_INTEGER;
    this.grouping = true;
  }

  endGroup() {
    if (!this.grouping) return;
    this.manager.stopCapturing();
    this.manager.captureTimeout = 0;
    this.grouping = false;
  }

  undo() {
    this.endGroup();
    return this.manager.undo() !== null;
  }

  redo() {
    this.endGroup();
    return this.manager.redo() !== null;
  }

  // a point to come back to: the newest undo step right now (null for a clean slate)
  mark(): unknown {
    return this.manager.undoStack.at(-1) ?? null;
  }

  // true when undoing back to the mark would change something and the mark still exists
  canRestore(mark: unknown) {
    const stack = this.manager.undoStack as unknown[];
    if (mark !== null && !stack.includes(mark)) return false;
    return stack.length > 0 && stack.at(-1) !== mark;
  }

  // undoes every step made after the mark; each one can be redone
  restore(mark: unknown) {
    if (!this.canRestore(mark)) return false;
    this.endGroup();
    while (this.manager.undoStack.length && this.manager.undoStack.at(-1) !== mark)
      this.manager.undo();
    return true;
  }

  get canUndo() {
    return this.manager.canUndo();
  }

  get canRedo() {
    return this.manager.canRedo();
  }
}
