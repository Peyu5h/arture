import type { TextRun } from "@arture/schema";
import { expect, it } from "vitest";
import { append, docToRuns, runsToDoc } from "@/editor/text/doc";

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

it("words typed before the rich editor is here keep the style at the end", () => {
  const runs = [r("Big "), r("sale", { weight: 700 })];
  expect(append(runs, " now")).toEqual([r("Big "), r("sale now", { weight: 700 })]);
  expect(append(runs, "")).toEqual(runs);
});
