import type { Editor } from "@tiptap/core";

// the text editor open over the canvas, so chrome can style its selection
let current: Editor | null = null;
let version = 0;
const listeners = new Set<() => void>();
const bump = () => {
  version++;
  for (const l of listeners) l();
};

export const activeText = {
  get: () => current,
  version: () => version,
  set(e: Editor | null) {
    current?.off("transaction", bump);
    current = e;
    e?.on("transaction", bump);
    bump();
  },
  subscribe(l: () => void) {
    listeners.add(l);
    return () => {
      listeners.delete(l);
    };
  },
};
