import type { TextRun } from "@arture/schema";
import { expect, it } from "vitest";
import { docToRuns, posOf, runsToDoc } from "@/editor/text/doc";

const r = (text: string, extra: Partial<TextRun> = {}): TextRun => ({
  text,
  font: "Geist",
  weight: 400,
  size: 24,
  color: "#111111",
  ...extra,
});

it("round trips mixed runs and paragraphs", () => {
  const runs = [
    r("Big "),
    r("sale", { weight: 700, italic: true }),
    r("\n\nToday only", { size: 12 }),
  ];
  const doc = runsToDoc(runs);
  expect(doc.content).toHaveLength(3);
  expect(docToRuns(doc, runs[0]!)).toEqual([
    r("Big "),
    r("sale\n\n", { weight: 700, italic: true }),
    r("Today only", { size: 12 }),
  ]);
});

it("gives unmarked text the style before it and keeps one run when empty", () => {
  const doc = {
    type: "doc",
    content: [
      {
        type: "paragraph",
        content: [
          {
            type: "text",
            text: "a",
            marks: [{ type: "textStyle", attrs: { ...r(""), text: undefined, size: 40 } }],
          },
        ],
      },
      { type: "paragraph", content: [{ type: "text", text: "pasted" }] },
    ],
  };
  expect(docToRuns(doc, r(""))).toEqual([r("a\npasted", { size: 40 })]);
  expect(docToRuns({ type: "doc", content: [{ type: "paragraph" }] }, r("old"))).toEqual([r("")]);
});

it("finds the place of a character among paragraphs", () => {
  // "ab\n\nc": a paragraph of two, an empty one, one of one
  expect([0, 2, 3, 4, 5].map((at) => posOf("ab\n\nc", at))).toEqual([1, 3, 5, 7, 8]);
});
