import { invented, runTool } from "@arture/ai-client";
import { type PieceBrief, sizeOf } from "@arture/ai-client/piece";
import { Engine } from "@arture/engine";
import { describe, expect, test, vi } from "vitest";
import { shapePage } from "@/editor/ask/piece/begin";
import { factsOf, knownBy, said, startOf, typed } from "@/editor/ask/piece/said";
import { withFacts } from "@/editor/ask/piece/use-piece";

vi.mock("@/editor/ask/piece/photo", () => ({ pictureOf: () => undefined }));

const piece: PieceBrief = {
  kind: "shop",
  facts: { shop: "QuickFix", phone: "000 000 0000" },
  samples: ["phone"],
};

describe("what a request carries", () => {
  test("facts travel with the words and come back out", () => {
    expect(said("hello")).toEqual([{ type: "text", text: "hello" }]);
    const parts = said("Poster", piece);
    expect(factsOf(parts)).toEqual(piece);
    // the model reads them in words, which are not shown
    expect(parts.at(-1)).toMatchObject({ text: expect.stringMatching(/Shop: QuickFix/) });
    expect(typed(parts)).toBe("Poster");
    expect(factsOf([{ type: "data-facts", data: { kind: "nothing" } }])).toBeUndefined();
  });

  test("designers who hear only words are told which facts stand in", () => {
    const all = withFacts({ text: "Poster", piece });
    expect(all).toMatch(/^Poster\n\nFACTS.*Shop: QuickFix\nSTAND-INS.*Phone: 000 000 0000$/s);
  });

  test("a fact is known from the request, the card or the page, and nothing else is", () => {
    const engine = new Engine();
    const page = engine.addPage(1080, 1080);
    const layer = { op: "create", id: "tmp_a", type: "text", parentId: page };
    const ops = [{ ...layer, text: "Call 555 0142", props: { x: 9, y: 9, w: 400 } }];
    runTool(engine, page, "apply_ops", { label: "Phone", ops });
    const known = knownBy(engine, [{ parts: said("Sale on Friday", piece) }])!;
    expect(invented("QuickFix, Friday, 555 0142, 000 000 0000", known)).toEqual([]);
    expect(invented("Saturday, 555 0199", known)).toHaveLength(2);
    expect(knownBy(engine, [{ parts: said("Translate it to French") }])).toBeUndefined();
  });

  test("the samples of the design it begins from are nobody's facts", () => {
    const engine = new Engine();
    const page = engine.addPage(1080, 1080);
    const layer = { op: "create", id: "tmp_a", type: "text", parentId: page };
    const ops = [{ ...layer, text: "Call 555 0142", props: { x: 9, y: 9, w: 400 } }];
    runTool(engine, page, "apply_ops", { label: "Phone", ops });
    const [id] = engine.store.childIds(page);
    const samples = [{ id: id!, name: "Phone", words: "Call 555 0142" }];
    const start = { slug: "diwali-invite", title: "Diwali evening", ids: [id!], samples };
    const parts = said("Diwali invite on Friday", undefined, start);
    expect(startOf(parts)).toEqual({ slug: "diwali-invite", title: "Diwali evening" });
    expect(invented("555 0142", knownBy(engine, [{ parts }], samples)!)).toHaveLength(1);
  });
});

test("a plain page takes the shape of the piece, a chosen size stays", () => {
  const engine = new Engine();
  const page = engine.addPage(1080, 1080);
  shapePage(engine, page, "Wedding invite", { kind: "wedding", look: "botanical" });
  expect(engine.store.get(page)).toMatchObject({ ...sizeOf("wedding", ""), type: "page" });
  // the next page starts in the shape of the one before it
  const { w, h } = sizeOf("wedding", "");
  const next = engine.addPage(w, h);
  shapePage(engine, next, "Business card for the same couple", { kind: "card" });
  expect(engine.store.get(next)).toMatchObject(sizeOf("card", ""));
  const own = engine.addPage(800, 600, "#ffffff");
  shapePage(engine, own, "Wedding invite", { kind: "wedding" });
  expect(engine.store.get(own)).toMatchObject({ w: 800, h: 600 });
});
