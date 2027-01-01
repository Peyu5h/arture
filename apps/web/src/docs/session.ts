import * as Y from "yjs";
import { LocalStore } from "@/lib/local-store";
import { isLook, type Look } from "./looks";

export const FIELD = "content";

export type Cover = { src: string; url?: string | null; y: number };

// changes of the page by its user, which can be taken back like those of the text
export const PAGE = "page";

// what belongs to the page rather than to its text
export class Page {
  private map: Y.Map<unknown>;
  constructor(readonly ydoc: Y.Doc) {
    this.map = ydoc.getMap(PAGE);
  }
  subscribe = (l: () => void) => {
    this.map.observe(l);
    return () => this.map.unobserve(l);
  };
  wide = () => this.map.get("wide") === true;
  look = (): Look => {
    const look = this.map.get("look");
    return isLook(look) ? look : "plain";
  };
  setLook = (look: Look) => this.set("look", look);
  cover = () => (this.map.get("cover") as Cover | undefined) ?? null;
  setWide = (wide: boolean) => this.set("wide", wide);
  setCover = (cover: Cover | null) => this.set("cover", cover);
  private set(key: string, value: unknown) {
    this.ydoc.transact(() => {
      if (value === null) this.map.delete(key);
      else this.map.set(key, value);
    }, PAGE);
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
