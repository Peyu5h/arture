import * as Y from "yjs";
import type { Cell, Rect } from "../a1";
import type { Book } from "../book";
import type { Note } from "../note";
import type { Sheet } from "../sheet";
import { restyle } from "./looks";

export const LINKED = { color: "#1155cc", underline: true } as const;
const PLAIN = { color: null, underline: null };

// a sheet from before there were notes gets a map for them
export function hang(sheet: Sheet, { r, c }: Cell, note: Note | null) {
  const key = sheet.key(r, c);
  if (!note?.text && !note?.link) return void sheet.part<Note>("notes")?.delete(key);
  if (!sheet.part("notes")) sheet.y.set("notes", new Y.Map());
  sheet.part<Note>("notes").set(key, note);
}

// what is left out stays as it is, and empty words take it away. `as` joins edits in a row
export function annotate(book: Book, sheet: Sheet, cell: Cell, patch: Note, as?: string) {
  const old = sheet.noteAt(cell.r, cell.c);
  const next = { ...old, ...patch };
  book.edit(() => {
    hang(sheet, cell, next);
    if (!old?.link === !next.link) return;
    const at: Rect = { r0: cell.r, r1: cell.r, c0: cell.c, c1: cell.c };
    restyle(book, sheet, [at], next.link ? LINKED : PLAIN);
  }, as);
}
