import * as Y from "yjs";
import { z } from "zod";

const By = z.object({
  // this browser, and the account when there is one
  device: z.string(),
  user: z.string().optional(),
  name: z.string(),
});
export type By = z.infer<typeof By>;
const Note = z.object({ id: z.string(), by: By, at: z.number(), text: z.string() });
export type Note = z.infer<typeof Note>;
const Bytes = z.instanceof(Uint8Array);
const Thread = z.object({
  id: z.string(),
  // the words as they were, for when they are gone
  quote: z.string(),
  from: Bytes,
  to: Bytes,
  // when it was resolved
  done: z.number().nullable(),
  notes: z.array(Note).min(1),
});
export type Thread = z.infer<typeof Thread>;

const mapOf = (doc: Y.Doc) => doc.getMap<Y.Map<unknown>>("comments");

export function threadsIn(doc: Y.Doc): Thread[] {
  return [...mapOf(doc)].flatMap(([id, t]) => {
    const r = Thread.safeParse({ ...Object.fromEntries(t), id, notes: notesOf(t)?.toArray() });
    return r.success ? [r.data] : [];
  });
}
const notesOf = (t: Y.Map<unknown> | undefined) => t?.get("notes") as Y.Array<Note> | undefined;

export function watch(doc: Y.Doc, changed: () => void) {
  const map = mapOf(doc);
  map.observeDeep(changed);
  return () => map.unobserveDeep(changed);
}

export function put(doc: Y.Doc, { id, notes, ...rest }: Thread) {
  doc.transact(() => {
    const list = new Y.Array<Note>();
    list.push(notes);
    mapOf(doc).set(id, new Y.Map<unknown>([...Object.entries(rest), ["notes", list]]));
  });
}
export const reply = (doc: Y.Doc, id: string, note: Note) =>
  notesOf(mapOf(doc).get(id))?.push([note]);
export const setDone = (doc: Y.Doc, id: string, done: number | null) =>
  mapOf(doc).get(id)?.set("done", done);
export const remove = (doc: Y.Doc, id: string) => mapOf(doc).delete(id);
