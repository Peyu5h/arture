import { IndexeddbPersistence } from "y-indexeddb";
import * as Y from "yjs";
import { Session } from "./session";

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
  void session.pieces.sweep(session.photo.used()).catch(() => undefined);
  return { session, close: () => void close(session) };
}
