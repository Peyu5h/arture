import { type Editor, Extension } from "@tiptap/core";
import { type EditorState, Plugin, PluginKey, type Transaction } from "@tiptap/pm/state";
import type { DecorationSet } from "@tiptap/pm/view";

// something drawn over the text whose code is loaded on first use. it is never in the document
export interface Layer<T> {
  init: (state: EditorState) => T;
  apply: (tr: Transaction, now: T, state: EditorState) => T;
  draw: (now: T, state: EditorState) => DecorationSet | null;
  key?: (e: KeyboardEvent) => boolean;
}

type Held<T> = { layer: Layer<T>; now: T } | null;

// its place in the editor is there from the start: a plugin added later restarts all the others
export function late<T>(name: string, priority = 100) {
  const key = new PluginKey<Held<T>>(name);
  const extension = Extension.create({
    name,
    priority,
    addProseMirrorPlugins: () => [
      new Plugin<Held<T>>({
        key,
        state: {
          init: () => null,
          apply(tr, held, _, state) {
            const layer = tr.getMeta(key) as Layer<T> | undefined;
            if (layer) return { layer, now: layer.init(state) };
            return held && { ...held, now: held.layer.apply(tr, held.now, state) };
          },
        },
        props: {
          decorations(state) {
            const held = key.getState(state);
            return held && held.layer.draw(held.now, state);
          },
          handleKeyDown: (view, e) => !!key.getState(view.state)?.layer.key?.(e),
        },
      }),
    ],
  });
  return {
    extension,
    of: (state: EditorState) => key.getState(state)?.now ?? null,
    load(editor: Editor, layer: Layer<T>) {
      if (!key.getState(editor.state)) editor.view.dispatch(editor.state.tr.setMeta(key, layer));
    },
  };
}
