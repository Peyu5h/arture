import { toast } from "@arture/ui";
import { IndexeddbPersistence } from "y-indexeddb";
import * as Y from "yjs";
import { z } from "zod";
import { takeFirst } from "@/lib/first-ask";
import { takeOver } from "@/video/handoff";
import type { Kept as Results } from "./files/protocol";
import { RESULTS, Session } from "./session";

const Result = z.union([z.number(), z.string(), z.boolean(), z.object({ error: z.string() })]);
const Kept = z.array(z.tuple([z.string(), z.array(z.tuple([z.string(), Result]))]));

export const storeName = (id: string) => `arture:doc:${id}`;
// one that was given up must not put in the first sheet: another may already be on its way
export async function openSession(id: string, off: AbortSignal): Promise<Session | null> {
  const doc = new Y.Doc();
  const store = new IndexeddbPersistence(storeName(id), doc);
  await store.whenSynced;
  let kept: Results = Kept.safeParse(await store.get(RESULTS)).data ?? [];
  if (!off.aborted && !doc.getMap("sheets").size) kept = await fill(id, doc);
  if (off.aborted) {
    void store.destroy();
    doc.destroy();
    return null;
  }
  const session = new Session(id, doc, store);
  for (const [sheet, results] of kept)
    for (const [key, v] of results) session.book.sheet(sheet)?.results.set(key, v);
  return session;
}

// what the dashboard sent along: a file, or the start that was picked
async function fill(id: string, doc: Y.Doc): Promise<Results> {
  const [file] = takeOver(id);
  const start = takeFirst(id);
  if (file) {
    const { missing, openFile } = await import("./files/files");
    try {
      const { results, told } = await openFile(file, doc);
      const what = missing(told);
      if (what) toast(`Opened ${file.name}`, { description: what, duration: 12_000 });
      return results;
    } catch (e) {
      const why = e instanceof Error ? e.message : String(e);
      toast.error(`${file.name} could not be opened`, { description: why, duration: 12_000 });
    }
  }
  if (start) {
    const [{ begin, isSheetStart }, { Book }] = await Promise.all([
      import("./starts"),
      import("@arture/sheet"),
    ]);
    if (isSheetStart(start)) begin(new Book(doc), start);
  }
  return [];
}
