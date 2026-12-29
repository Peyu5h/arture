import type { Editor } from "@tiptap/core";
import { Decoration, DecorationSet } from "@tiptap/pm/view";
import type { Layer } from "../edit/late";
import { comments } from "../edit/slots";
import type { Range } from "./anchor";

export type Places = ReadonlyMap<string, Range>;
export type Marked = { places: Places; on: string | null; set: DecorationSet };
const NAME = "comments";

const layer: Layer<Marked> = {
  init: () => ({ places: new Map(), on: null, set: DecorationSet.empty }),
  apply(tr, now) {
    const given = tr.getMeta(NAME) as Pick<Marked, "places" | "on"> | undefined;
    if (given) {
      const all = [...given.places].map(([id, { from, to }]) =>
        Decoration.inline(from, to, {
          class: id === given.on ? "doc-noted doc-noted-on" : "doc-noted",
          "data-thread": id,
        }),
      );
      return { ...given, set: DecorationSet.create(tr.doc, all) };
    }
    if (!tr.docChanged) return now;
    const moved = [...now.places].flatMap(([id, r]) => {
      const from = tr.mapping.map(r.from, 1);
      const to = tr.mapping.map(r.to, -1);
      return to > from ? [[id, { from, to }] as const] : [];
    });
    return { ...now, places: new Map(moved), set: now.set.map(tr.mapping, tr.doc) };
  },
  draw: ({ set }) => set,
};

export const markedIn = (editor: Editor) => comments.of(editor.state);

export function mark(editor: Editor, places: Places, on: string | null) {
  comments.load(editor, layer);
  const tr = editor.state.tr.setMeta(NAME, { places, on }).setMeta("addToHistory", false);
  editor.view.dispatch(tr);
}
