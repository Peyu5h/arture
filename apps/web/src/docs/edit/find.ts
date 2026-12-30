import { type Editor, Extension } from "@tiptap/core";
import type { Node } from "@tiptap/pm/model";
import { type EditorState, Plugin, PluginKey } from "@tiptap/pm/state";
import { Decoration, DecorationSet } from "@tiptap/pm/view";
import { undoStep } from "./replace";

type Hit = { from: number; to: number };
// jump: counts the times the person asked to be taken to a match
export type Found = { query: string; hits: Hit[]; at: number; jump: number };

const KEY = new PluginKey<Found>("find");
const NONE: Found = { query: "", hits: [], at: 0, jump: 0 };
export const foundIn = (s: EditorState) => KEY.getState(s) ?? NONE;

// a few letters become two when they are made small, which would move every place behind them
const small = (s: string) => {
  const all = s.toLowerCase();
  if (all.length === s.length) return all;
  return [...s].map((c) => (c.toLowerCase().length === c.length ? c.toLowerCase() : c)).join("");
};

export function hitsIn(doc: Node, query: string): Hit[] {
  const q = small(query);
  if (!q) return [];
  const out: Hit[] = [];
  doc.descendants((node, pos) => {
    if (!node.isTextblock) return true;
    // one character for each inline node keeps places in the text and in the document the same
    const text = small(node.textBetween(0, node.content.size, "\n", "\n"));
    for (let i = text.indexOf(q); i > -1; i = text.indexOf(q, i + q.length))
      out.push({ from: pos + 1 + i, to: pos + 1 + i + q.length });
    return false;
  });
  return out;
}

export const FindInPage = Extension.create({
  name: "findInPage",
  addProseMirrorPlugins: () => [
    new Plugin<Found>({
      key: KEY,
      state: {
        init: () => NONE,
        apply(tr, old) {
          const meta = tr.getMeta(KEY) as Partial<Found> | undefined;
          if (!meta && (!tr.docChanged || !old.query)) return old;
          const query = meta?.query ?? old.query;
          const hits = hitsIn(tr.doc, query);
          const at = Math.min(meta?.at ?? old.at, Math.max(0, hits.length - 1));
          return { query, hits, at, jump: old.jump + (meta ? 1 : 0) };
        },
      },
      props: {
        decorations(s) {
          const { hits, at } = foundIn(s);
          return DecorationSet.create(
            s.doc,
            hits.map((h, i) =>
              Decoration.inline(h.from, h.to, {
                class: i === at ? "doc-hit doc-hit-on" : "doc-hit",
              }),
            ),
          );
        },
      },
    }),
  ],
});

const send = (e: Editor, meta: Partial<Found>) =>
  e.view.dispatch(e.state.tr.setMeta(KEY, meta).setMeta("addToHistory", false));

// starts at the first match below the caret
export function find(e: Editor, query: string) {
  const { from } = e.state.selection;
  const first = hitsIn(e.state.doc, query).findIndex((h) => h.from >= from);
  send(e, { query, at: Math.max(0, first) });
}

// all in one step back. from the last to the first, so the places before stay right
function swap(e: Editor, hits: readonly Hit[], text: string) {
  const { tr } = e.state;
  for (const h of hits.toReversed()) tr.insertText(text, h.from, h.to);
  undoStep(e.state);
  e.view.dispatch(tr);
  undoStep(e.state);
}
export function replaceHit(e: Editor, text: string) {
  const { hits, at } = foundIn(e.state);
  const hit = hits[at];
  if (!hit) return;
  swap(e, [hit], text);
  // on to the next one, past a new word that holds the old one
  const now = foundIn(e.state).hits;
  const next = now.findIndex((h) => h.from >= hit.from + text.length);
  send(e, { at: Math.max(0, next) });
}
export function replaceHits(e: Editor, text: string) {
  const { hits } = foundIn(e.state);
  if (hits.length) swap(e, hits, text);
  return hits.length;
}

export function step(e: Editor, by: 1 | -1) {
  const { hits, at } = foundIn(e.state);
  if (hits.length) send(e, { at: (at + by + hits.length) % hits.length });
}
