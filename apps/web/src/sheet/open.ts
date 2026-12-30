import { IndexeddbPersistence } from "y-indexeddb";
import * as Y from "yjs";
import { z } from "zod";
import { RESULTS, Session } from "./session";

const Result = z.union([z.number(), z.string(), z.boolean(), z.object({ error: z.string() })]);
const Kept = z.array(z.tuple([z.string(), z.array(z.tuple([z.string(), Result]))]));

export const storeName = (id: string) => `arture:doc:${id}`;
// one that was given up must not put in the first sheet: another may already be on its way
export async function openSession(id: string, off: AbortSignal): Promise<Session | null> {
  const doc = new Y.Doc();
  const store = new IndexeddbPersistence(storeName(id), doc);
  await store.whenSynced;
  const kept = Kept.safeParse(await store.get(RESULTS));
  if (off.aborted) {
    void store.destroy();
    doc.destroy();
    return null;
  }
  const session = new Session(id, doc, store);
  for (const [sheet, results] of kept.data ?? [])
    for (const [key, v] of results) session.book.sheet(sheet)?.results.set(key, v);
  return session;
}
