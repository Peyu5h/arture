import * as Y from "yjs";
import { LocalStore } from "@/lib/local-store";

export const FIELD = "content";

export type Cover = { src: string; url?: string | null; y: number };

// what belongs to the page rather than to its text
export class Page {
  private map: Y.Map<unknown>;
  constructor(readonly ydoc: Y.Doc) {
    this.map = ydoc.getMap("page");
  }
  subscribe = (l: () => void) => {
    this.map.observe(l);
    return () => this.map.unobserve(l);
  };
  wide = () => this.map.get("wide") === true;
  cover = () => (this.map.get("cover") as Cover | undefined) ?? null;
  setWide = (wide: boolean) => void this.map.set("wide", wide);
  setCover(cover: Cover | null) {
    if (cover) this.map.set("cover", cover);
    else this.map.delete("cover");
  }
}

export interface OpenDocument {
  ydoc: Y.Doc;
  page: Page;
  close: () => void;
}

export async function openDocument(id: string, signal: AbortSignal): Promise<OpenDocument> {
  const ydoc = new Y.Doc();
  const store = new LocalStore(id, ydoc);
  const close = () => {
    void store.destroy();
    ydoc.destroy();
  };
  await store.whenSynced;
  if (signal.aborted) {
    close();
    throw signal.reason;
  }
  return { ydoc, page: new Page(ydoc), close };
}
