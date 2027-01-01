import { expect, it } from "vitest";
import {
  addressOf,
  annotate,
  applyBatch,
  Book,
  paste,
  remove,
  shortAddress,
  sort,
  take,
} from "../src";
import { readXlsx, writeXlsx } from "../src/xlsx";
import { at, made } from "./make";

const cell = (r: number, c: number) => ({ r, c });

it("knows addresses, and nothing that could run", () => {
  expect(addressOf("https://example.com/a?b=1")).toBe("https://example.com/a?b=1");
  expect(addressOf("www.example.com")).toBe("https://www.example.com");
  expect(addressOf("mina@example.com")).toBe("mailto:mina@example.com");
  expect(addressOf("example.com/shop", true)).toBe("https://example.com/shop");
  for (const bad of ["example.com", "v1.20", "see https://a.b", "javascript:alert(1)", "https://"])
    expect(addressOf(bad), bad).toBeUndefined();
  for (const bad of ["javascript:alert(1)", "data:text/html,x", "two words.com", "file:///etc"])
    expect(addressOf(bad, true), bad).toBeUndefined();
  expect(shortAddress("https://www.example.com/")).toBe("example.com");
});

it("keeps a note with its cell while rows come, go and change places", () => {
  const { book, sheet } = made([
    ["b", 2],
    ["a", 1],
    ["c", 3],
  ]);
  annotate(book, sheet, cell(0, 0), { text: "second" });
  annotate(book, sheet, cell(2, 0), { text: "third", link: "https://example.com" });
  sort(book, sheet, at("A1:B3"), [{ c: 0 }]);
  expect(sheet.noteAt(1, 0)).toEqual({ text: "second" });
  expect(sheet.noteAt(0, 0)).toBeUndefined();
  remove(book, sheet, "rows", 0, 1);
  expect(sheet.noteAt(0, 0)).toEqual({ text: "second" });
  remove(book, sheet, "rows", 0, 1);
  expect(sheet.notes).toEqual([{ r: 0, c: 0, text: "third", link: "https://example.com" }]);
  book.history.undo();
  expect(sheet.notes).toHaveLength(2);
});

it("copies notes, moves them, and takes the look of a link away with it", () => {
  const { book, sheet } = made([
    ["a", "b"],
    ["c", "d"],
  ]);
  annotate(book, sheet, cell(0, 0), { link: "https://example.com" });
  expect(sheet.style(0, 0).underline).toBe(true);
  annotate(book, sheet, cell(1, 1), { text: "covered" });
  paste(book, sheet, at("B2"), take(sheet, at("A1")));
  expect(sheet.noteAt(1, 1)).toEqual({ link: "https://example.com" });
  paste(book, sheet, at("D4"), take(sheet, at("A1"), true));
  expect([sheet.noteAt(0, 0), sheet.noteAt(3, 3)?.link]).toEqual([
    undefined,
    "https://example.com",
  ]);
  annotate(book, sheet, cell(3, 3), { link: undefined });
  expect(sheet.noteAt(3, 3)).toBeUndefined();
  expect(sheet.style(3, 3).underline).toBeUndefined();
});

it("goes into an excel file and comes back", () => {
  const { book, sheet } = made([["a", "b"]]);
  annotate(book, sheet, cell(0, 0), { text: "Ask Mina <soon> & twice\nreally" });
  annotate(book, sheet, cell(0, 1), { text: "both", link: "https://example.com/?a=1&b=2" });
  const back = new Book();
  expect(readXlsx(writeXlsx(book), back).lost).toEqual([]);
  expect(back.sheets[0]!.notes).toEqual(sheet.notes);
});

it("is written by a batch, which refuses what is no address", () => {
  const { book, sheet } = made([["a"]]);
  const done = applyBatch(book, { label: "x", notes: [{ at: "A1", text: "hi", link: "a.com" }] });
  expect(done.ok).toBe(true);
  expect(sheet.noteAt(0, 0)).toEqual({ text: "hi", link: "https://a.com" });
  applyBatch(book, { label: "x", notes: [{ at: "A1", text: "" }] });
  expect(sheet.noteAt(0, 0)).toEqual({ text: "", link: "https://a.com" });
  expect(applyBatch(book, { label: "x", notes: [{ at: "A1", link: "javascript:1" }] }).ok).toBe(
    false,
  );
});
