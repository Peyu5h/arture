import * as Y from "yjs";
import { LocalStore } from "@/lib/local-store";
import { ResumeSession } from "./session";

export async function openResume(id: string, off: AbortSignal) {
  const ydoc = new Y.Doc();
  const store = new LocalStore(id, ydoc);
  await store.whenSynced;
  const drop = () => {
    void store.destroy();
    ydoc.destroy();
  };
  if (off.aborted) return drop();
  const session = new ResumeSession(id, ydoc);
  return {
    session,
    close: () => {
      session.close();
      drop();
    },
  };
}
