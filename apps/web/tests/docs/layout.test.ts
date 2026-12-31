import { Packer } from "docx";
import { strFromU8, unzipSync } from "fflate";
import { describe, expect, test } from "vitest";
import { toDocx } from "@/docs/convert/docx-out";
import { fromMarkdown, toMarkdown } from "@/docs/convert/markdown";
import { currentBlock, removeBlock, shiftBlock } from "@/docs/edit/block-ops";
import { addColumn, columnsAt, dropColumn } from "@/docs/nodes/columns";
import { pack, survives, unpack } from "@/docs/write/pack";
import { page } from "./kit";

const COLUMNS =
  "<!-- columns -->\n\nleft\n\n- a\n- b\n\n<!-- column -->\n\n## Right\n\nmore\n\n<!-- end columns -->";
const again = (md: string) => toMarkdown({ type: "doc", content: fromMarkdown(md) }).trim();
const word = async (md: string) => {
  const doc = { type: "doc", content: fromMarkdown(md) };
  const zip = unzipSync(await Packer.toBuffer(toDocx("t", doc)));
  return strFromU8(zip["word/document.xml"]!);
};

describe("columns", () => {
  test("keep their blocks through Markdown", () => {
    expect(fromMarkdown(COLUMNS)[0]).toMatchObject({
      type: "columns",
      content: [{ type: "column" }, { type: "column" }],
    });
    expect(again(COLUMNS)).toBe(COLUMNS);
  });
  test("a line in one is a block of its own, and a column is never without a line", () => {
    const p = page(COLUMNS);
    p.caret("more");
    expect(currentBlock(p.editor.state)).toBe(p.at("more") - 1);
    shiftBlock(p.editor, -1);
    expect(p.md()).toContain("more\n\n## Right");
    removeBlock(p.editor, p.at("more") - 1);
    removeBlock(p.editor, p.at("Right") - 1);
    expect(p.md()).toContain("- b\n\n<!-- column -->");
  });
  test("one more, up to four, and the words of a column that goes stay", () => {
    const p = page(COLUMNS);
    p.caret("left");
    expect(addColumn(p.editor)).toBe(true);
    expect(columnsAt(p.editor)).toMatchObject({ index: 1, full: false });
    addColumn(p.editor);
    expect(addColumn(p.editor)).toBe(false);
    dropColumn(p.editor);
    dropColumn(p.editor);
    p.caret("Right");
    dropColumn(p.editor);
    expect(p.md()).toBe("left\n\n- a\n- b\n\n## Right\n\nmore");
  });
});

describe("formulas", () => {
  test("in a line and on their own, through Markdown", () => {
    const md = "So $a^2 + b^2$ holds.\n\n$$\n\\frac{1}{2}\n$$";
    expect(fromMarkdown(md)).toMatchObject([
      { content: [{}, { type: "formula", attrs: { tex: "a^2 + b^2" } }, {}] },
      { type: "equation", attrs: { tex: "\\frac{1}{2}" } },
    ]);
    expect(again(md)).toBe(md);
  });
  test("prices are no formulas", () => {
    const md = "From $5 to $10, or $20 each.";
    expect(fromMarkdown(md)[0]!.content).toHaveLength(1);
    expect(again(md)).toBe(md);
    // signs somebody typed as text stay text
    const typed = [{ type: "paragraph", content: [{ type: "text", text: "a $b$ c" }] }];
    expect(fromMarkdown(toMarkdown({ type: "doc", content: typed }))).toEqual(typed);
  });
  test("are real ones in Word", async () => {
    const xml = await word("$$\n\\sum_{i=1}^{n} \\frac{\\sqrt{x_i}}{2} < 3\n$$");
    for (const part of ["m:nary", "m:f>", "m:rad", "m:sSub", "&lt;"]) expect(xml).toContain(part);
    // what word has no shape for stays as it is written
    expect(await word("$$\n\\begin{matrix} a & b \\end{matrix}\n$$")).toContain("begin{matrix}");
  });
});

test("the contents of the page come through, to Word as its own", async () => {
  expect(fromMarkdown("[TOC]\n\n## One")[0]).toMatchObject({ type: "contents" });
  expect(again("[TOC]\n\n## One")).toBe("[TOC]\n\n## One");
  expect(await word("[TOC]\n\n## One")).toContain("TOC ");
  expect(await word(COLUMNS.replace("left", "[TOC]"))).not.toContain("TOC ");
});

test("the agent sees and keeps all of them", () => {
  const blocks = fromMarkdown(`${COLUMNS}\n\n$$\nx\n$$\n\nso $y$ is\n\n[TOC]`);
  expect(blocks.map(survives)).toEqual([true, true, true, true]);
  const packed = pack(blocks);
  expect(packed.kept).toEqual([]);
  expect(unpack(packed.text, packed, blocks)).toMatchObject({ ok: true, blocks });
});
