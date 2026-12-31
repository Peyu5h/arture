import { Photo } from "@arture/photo";
import { IndexeddbPersistence } from "y-indexeddb";
import * as Y from "yjs";
import { read } from "@/components/history/restore";
import { versions } from "@/lib/versions";
import { Session } from "./session";

// painted pieces that the photo or one of its older versions is made of
async function inUse(id: string, { photo }: Session) {
  const used = photo.used();
  for (const v of await versions.list(id)) {
    const state = await versions.state(v);
    if (state) for (const p of new Photo(read(state)).used()) used.add(p);
  }
  return used;
}

export async function openSession(id: string, off: AbortSignal) {
  const ydoc = new Y.Doc();
  const store = new IndexeddbPersistence(`arture:doc:${id}`, ydoc);
  await store.whenSynced;
  const close = async (s?: Session) => {
    s?.close();
    await s?.pieces.settled();
    void store.destroy();
    ydoc.destroy();
  };
  if (off.aborted) {
    void close();
    return null;
  }
  const session = new Session(id, ydoc);
  void inUse(id, session)
    .then((used) => session.pieces.sweep(used))
    .catch(() => undefined);
  return { session, close: () => void close(session) };
}
