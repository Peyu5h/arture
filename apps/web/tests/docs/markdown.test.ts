import { getSchema, type JSONContent } from "@tiptap/core";
import { Node } from "@tiptap/pm/model";
import { describe, expect, test } from "vitest";
import { fromMarkdown, openMarkdown, toMarkdown } from "@/docs/convert/markdown";
import { content } from "@/docs/schema";
import { STARTS } from "@/docs/starts";

const schema = getSchema(content);
const read = (md: string) => fromMarkdown(md);
const back = (md: string) => toMarkdown({ type: "doc", content: read(md) }).trim();
const types = (blocks: JSONContent[]) => blocks.map((b) => b.type);

describe("markdown", () => {
  // what is written the way the export writes it comes back letter for letter
  test.each([
    ["headings", "# One\n\n## Two\n\n### Three"],
    ["marks", "Some **bold**, *italic*, ~~struck~~, `code` and [a link](https://example.com)."],
    ["marks without a sign of their own", "==marked== and <u>under</u>"],
    ["a colour", 'Some <span data-ink="red">**red** words</span> here'],
    ["nested lists", "- one\n- two\n  - deep\n- three"],
    ["a numbered list with its start", "3. three\n4. four"],
    ["tasks", "- [ ] open\n- [x] done"],
    ["quote", "> quoted\n>\n> twice"],
    ["callout", "> [!WARNING]\n> Mind the step"],
    ["toggle", "<details open>\n<summary>**More** here</summary>\n\nInside\n\n- a\n\n</details>"],
    [
      "toggles in each other, and one with a heading",
      "<details>\n<summary><h2>Top</h2></summary>\n\n<details open>\n<summary>In</summary>\n\nDeep\n\n</details>\n\n</details>",
    ],
    ["divider", "above\n\n---\n\nbelow"],
    ["code", "```typescript\nconst a = 1 < 2;\n\nlet b;\n```"],
    ["table", "| Name | Count |\n| ---- | ----- |\n| A    | 1     |"],
    ["picture", '![A view](https://example.com/a.png "The caption")'],
    ["signs that mean nothing here", "R&D is 5 > 4 and snake_case"],
  ])("%s", (_, md) => {
    expect(back(md)).toBe(md);
  });

  test("everything read fits the schema", () => {
    const md =
      "# A\n\n- a\n  1. b\n\n> [!TIP]\n> - x\n\n![p](https://example.com/p.png)\n\n| a |\n| - |\n| b |";
    Node.fromJSON(schema, { type: "doc", content: read(md) }).check();
  });

  test("a quote stays a quote and a callout keeps its kind", () => {
    expect(types(read("> words"))).toEqual(["blockquote"]);
    expect(read("> [!TIP]\n> words")[0]).toMatchObject({
      type: "callout",
      attrs: { tone: "tip" },
    });
  });

  test("a first heading becomes the title", () => {
    const { title, blocks } = openMarkdown("# The *plan*\n\nWords");
    expect(title).toBe("The plan");
    expect(types(blocks)).toEqual(["paragraph"]);
    expect(openMarkdown("Words first\n\n# Later").title).toBeNull();
  });

  test("the starting points survive a trip through a file", () => {
    for (const { blocks } of Object.values(STARTS)) {
      Node.fromJSON(schema, { type: "doc", content: blocks }).check();
      const md = toMarkdown({ type: "doc", content: blocks });
      expect(toMarkdown({ type: "doc", content: read(md) })).toBe(md);
    }
  });
});

test("only real front matter is left out", () => {
  const said = (md: string) => JSON.stringify(fromMarkdown(md));
  expect(said("---\ntitle: x\ntags: [a]\n---\nHello")).not.toContain("tags");
  expect(said("---\n\nIntro text\n\n---\n\nRest")).toContain("Intro text");
});
