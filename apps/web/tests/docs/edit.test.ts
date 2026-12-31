import { describe, expect, test } from "vitest";
import { fromMarkdown } from "@/docs/convert/markdown";
import { findBlocks } from "@/docs/edit/block-list";
import { duplicateBlock, moveBlock, removeBlock, shiftBlock } from "@/docs/edit/block-ops";
import { hitsIn } from "@/docs/edit/find";
import { replaceRange } from "@/docs/edit/replace";
import { page } from "./kit";

describe("swapping text for new text", () => {
  test("words inside a sentence, in one step", () => {
    const p = page("## A dull heading\n\nBefore old words after.");
    const from = p.at("old words");
    const now = replaceRange(p.editor, { from, to: from + 9 }, fromMarkdown("**new** ones"));
    expect(p.md()).toBe("## A dull heading\n\nBefore **new** ones after.");
    expect(p.steps()).toBe(1);
    expect(p.editor.state.doc.textBetween(now.from, now.to)).toBe("new ones");
  });

  test("a whole heading keeps being one when words come back", () => {
    const p = page("## Dull\n\nText");
    const from = p.at("Dull");
    replaceRange(p.editor, { from, to: from + 4 }, fromMarkdown("Bright"));
    expect(p.md()).toBe("## Bright\n\nText");
  });

  test("paragraphs for several blocks, with no empty line left", () => {
    const p = page("One\n\nTwo\n\nThree");
    const range = { from: p.at("One"), to: p.at("Two") + 3 };
    const now = replaceRange(p.editor, range, fromMarkdown("- a\n- b"));
    expect(p.md()).toBe("- a\n- b\n\nThree");
    expect(p.editor.state.doc.textBetween(now.from, now.to, " ")).toBe("a b");
  });
});

describe("moving blocks", () => {
  test("a paragraph to the top, and back under the last one", () => {
    const p = page("One\n\nTwo\n\nThree");
    moveBlock(p.editor, p.block("Three"), 0);
    expect(p.md()).toBe("Three\n\nOne\n\nTwo");
    moveBlock(p.editor, p.block("Three"), p.end("Two"));
    expect(p.md()).toBe("One\n\nTwo\n\nThree");
  });

  test("an item out of its list brings a list, and the last one takes it along", () => {
    const p = page("Top\n\n- a\n- b");
    moveBlock(p.editor, p.block("b"), 0);
    expect(p.md()).toBe("- b\n\nTop\n\n- a");
    moveBlock(p.editor, p.block("b"), p.block("a"));
    expect(p.md()).toBe("Top\n\n- b\n- a");
  });

  test("a bullet among tasks becomes a task", () => {
    const p = page("- [ ] one\n- [x] two\n\nBetween\n\n- three");
    moveBlock(p.editor, p.block("three"), p.block("two"));
    expect(p.md()).toBe("- [ ] one\n- [ ] three\n- [x] two\n\nBetween");
  });

  test("up and down with the keys, and never past the ends", () => {
    const p = page("One\n\nTwo");
    p.caret("Two");
    shiftBlock(p.editor, -1);
    expect(p.md()).toBe("Two\n\nOne");
    shiftBlock(p.editor, -1);
    expect(p.md()).toBe("Two\n\nOne");
  });

  test("copies and deletes", () => {
    const p = page("One\n\n- a");
    duplicateBlock(p.editor, p.block("a"));
    expect(p.md()).toBe("One\n\n- a\n- a");
    removeBlock(p.editor, p.block("One"));
    expect(p.md()).toBe("- a\n- a");
  });
});

test("blocks are found by what people call them", () => {
  const first = (q: string) => findBlocks(q)[0]?.id;
  expect(first("h2")).toBe("h2");
  expect(first("todo")).toBe("todo");
  expect(first("image")).toBe("picture");
  expect(first("tab")).toBe("table");
  expect(findBlocks("zzz")).toEqual([]);
});

test("find looks across marks and in any case, but not across blocks", () => {
  const { doc } = page("The **Sha**red page\n\nshared\n\nsha\n\nred").editor.state;
  expect(hitsIn(doc, "shared").map((h) => doc.textBetween(h.from, h.to))).toEqual([
    "Shared",
    "shared",
  ]);
});

test("find holds its places behind a letter that grows when made small", () => {
  const p = page("İ cat and CAT");
  const at = p.at("cat");
  expect(hitsIn(p.editor.state.doc, "cat")).toEqual([
    { from: at, to: at + 3 },
    { from: at + 8, to: at + 11 },
  ]);
});
