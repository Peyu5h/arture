import type { JSONContent } from "@tiptap/core";
import { Packer } from "docx";
import { strFromU8, unzipSync } from "fflate";
import mammoth from "mammoth";
import { describe, expect, test } from "vitest";
import { toDocx } from "@/docs/convert/docx-out";
import { fromMarkdown } from "@/docs/convert/markdown";
import { partAt } from "@/docs/convert/notes";

const PIXEL = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==",
  "base64",
);

async function file(doc: JSONContent, shots = new Map()) {
  const bytes = await Packer.toBuffer(toDocx("The plan", doc, shots));
  const parts = unzipSync(new Uint8Array(bytes));
  return {
    parts,
    xml: strFromU8(parts["word/document.xml"]!),
    html: (await mammoth.convertToHtml({ buffer: bytes })).value,
  };
}
const from = (md: string) => file({ type: "doc", content: fromMarkdown(md) });

describe("word file", () => {
  test("headings, marks and links are real ones", async () => {
    const { html, xml } = await from(
      "## Why\n\nSome **bold** and *slanted* words, [a link](https://example.com/a).",
    );
    expect(xml).toContain('<w:pStyle w:val="Title"/>');
    expect(html).toContain("<h2>Why</h2>");
    expect(html).toContain("<strong>bold</strong> and <em>slanted</em>");
    expect(html).toContain('<a href="https://example.com/a">a link</a>');
  });

  test("lists nest and count, each from its own start", async () => {
    const { html } = await from("- a\n  - b\n\n1. x\n2. y\n\nBetween\n\n1. again");
    expect(html).toContain("<ul><li>a<ul><li>b</li></ul></li></ul>");
    expect(html).toContain("<ol><li>x</li><li>y</li></ol>");
    expect(html).toContain("<ol><li>again</li></ol>");
  });

  test("tasks are boxes that can be ticked", async () => {
    const { xml } = await from("- [ ] open\n- [x] done");
    expect(xml.match(/<w14:checked w14:val="(\d)"/g)).toEqual([
      '<w14:checked w14:val="0"',
      '<w14:checked w14:val="1"',
    ]);
  });

  test("only the first row of a table is its header", async () => {
    const { html, xml } = await from("| a | b |\n| - | - |\n| 1 | 2 |\n| 3 | 4 |");
    expect(xml.match(/<w:tblHeader/g)).toHaveLength(1);
    expect(html.match(/<tr>/g)).toHaveLength(3);
    expect(html).toContain("<td><p>1</p></td>");
  });

  test("a picture goes in with its words and its caption", async () => {
    const picture = {
      type: "picture",
      attrs: { src: "local:x", alt: "A dot", width: 50 },
      content: [{ type: "text", text: "Seen from above" }],
    };
    const { parts, xml, html } = await file(
      { type: "doc", content: [picture] },
      new Map([[picture, { data: new Uint8Array(PIXEL), type: "png", w: 400, h: 200 }]]),
    );
    expect(Object.keys(parts).some((n) => /^word\/media\/.+\.png$/.test(n))).toBe(true);
    expect(xml).toContain('descr="A dot"');
    expect(html).toContain("Seen from above");
    const [, cx, cy] = xml.match(/<wp:extent cx="(\d+)" cy="(\d+)"/)!;
    expect(Number(cx) / Number(cy)).toBeCloseTo(2, 1);
  });

  test("code with a comment in it goes out whole", async () => {
    const doc = { type: "doc", content: fromMarkdown("```js\nconst a = 1;\nconst b = 2;\n```") };
    const parted = partAt(doc, [{ from: 7, to: 8 }]);
    expect(parted.content![0]!.content!.length).toBe(3);
    const bytes = await Packer.toBuffer(
      toDocx("t", parted, new Map(), { notes: [[{ by: "Ana", at: new Date(0), text: "why" }]] }),
    );
    const xml = strFromU8(unzipSync(new Uint8Array(bytes))["word/document.xml"]!);
    const said = [...xml.matchAll(/<w:t[ >][^<]*<|<w:br\/>/g)].map((m) => m[0]).join("");
    expect(said.replace(/<w:br\/>/g, "\n").replace(/<w:t[^>]*>|</g, "")).toContain(
      "const a = 1;\nconst b = 2;",
    );
    expect(xml).toContain("w:commentRangeStart");
    expect(xml).toContain("w:commentRangeEnd");
  });

  test("the style of the page goes along", async () => {
    const zip = unzipSync(
      await Packer.toBuffer(
        toDocx("t", { content: fromMarkdown("## Part") }, new Map(), { look: "formal" }),
      ),
    );
    expect(strFromU8(zip["word/styles.xml"]!)).toMatch(/Title"[\s\S]*?<w:jc w:val="center"/);
    expect(strFromU8(zip["word/styles.xml"]!)).toContain('w:ascii="Garamond"');
  });
  test("callouts and code keep styles of their own", async () => {
    const { xml } = await from("> [!TIP]\n> Try it\n\n```js\nlet a;\n\nlet b;\n```");
    expect(xml).toContain('<w:pStyle w:val="CalloutTip"/>');
    expect(xml).toContain('<w:pStyle w:val="Code"/>');
  });

  test("comments stand at their words, with the answers under them", async () => {
    const doc = { type: "doc", content: fromMarkdown("One two **three** four.\n\nNext line") };
    // "two three", and "four" up to "Next"
    const parted = partAt(doc, [
      { from: 5, to: 14 },
      { from: 15, to: 26 },
    ]);
    const at = new Date("2026-12-29T10:00:00Z");
    const notes = [
      [
        { by: "Asha", at, text: "Is it?\nReally?" },
        { by: "Guest", at, text: "Yes" },
      ],
      [{ by: "Ravi", at, text: "Check" }],
    ];
    const bytes = await Packer.toBuffer(toDocx("The plan", parted, new Map(), { notes }));
    const parts = unzipSync(new Uint8Array(bytes));
    const xml = strFromU8(parts["word/document.xml"]!);
    const said = strFromU8(parts["word/comments.xml"]!);
    const plain = xml
      .replace(/<w:commentRangeStart w:id="(\d)"\/>/g, "[$1 ")
      .replace(/<w:commentRangeEnd w:id="(\d)"\/>/g, " $1]")
      .replace(/<[^>]+>/g, "");
    expect(plain).toContain("One [0 [1 two three 0] 1] [2 four.Next 2] line");
    expect(said.match(/w:author="(\w+)"/g)).toEqual([
      'w:author="Asha"',
      'w:author="Guest"',
      'w:author="Ravi"',
    ]);
    expect((await mammoth.extractRawText({ buffer: bytes })).value).toContain(
      "One two three four.",
    );
  });
});
