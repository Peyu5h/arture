import { applyOps, Engine } from "@arture/engine";
import { wrapLanguageModel } from "ai";
import { expect, test } from "vitest";
import { DraftRequest, drafts, seeds, subject } from "../src/drafts";
import { scriptedModel } from "../src/script";

test("three drafts come back as ops that rebuild on the user's page", async () => {
  const engine = new Engine();
  const pageId = engine.addPage(1080, 1350);
  const req = DraftRequest.parse({
    brief: "Jazz night poster",
    pageId,
    page: { w: 1080, h: 1350 },
  });
  const out = await drafts(scriptedModel(), req);
  expect(out.map((d) => d.label)).toEqual(["Bold", "Calm", "Editorial"]);
  for (const d of out) expect(d.ops.length).toBeGreaterThan(0);
  const r = applyOps(engine, { label: "pick", ops: out[0]!.ops });
  expect(r.errors).toEqual([]);
  expect(engine.store.childIds(pageId).length).toBe(out[0]!.ops.length);
});

test("a request for options reaches each draft as one design", () => {
  expect(subject("Three options for a jazz night poster")).toBe("a jazz night poster");
  expect(subject("give me some ideas for my bakery's menu")).toBe("my bakery's menu");
  expect(subject("3 variants of a launch banner, dark")).toBe("a launch banner, dark");
  expect(subject("Options: summer sale flyer")).toBe("summer sale flyer");
  expect(subject("A poster with two options for lunch")).toBe(
    "A poster with two options for lunch",
  );
});

test("each direction gets its own palette and fonts, and keeps its colours", async () => {
  const s = seeds("a jazz night poster");
  expect(new Set(s.map((x) => x.palette.id)).size).toBe(3);
  expect(new Set(s.map((x) => x.pairing.id)).size).toBe(3);
  expect(s.every((x) => x.pairing.script === "latin")).toBe(true);
  const out = await drafts(
    scriptedModel(),
    DraftRequest.parse({ brief: "Jazz night poster", pageId: "p", page: { w: 1080, h: 1350 } }),
  );
  expect(out.map((d) => d.background)).toEqual(seeds("Jazz night poster").map((x) => x.palette.bg));
});

test("each draft starts knowing its page, without a read_doc round trip", async () => {
  const systems: string[] = [];
  const model = wrapLanguageModel({
    model: scriptedModel(),
    middleware: {
      specificationVersion: "v4",
      transformParams: async ({ params }) => {
        const first = params.prompt[0];
        systems.push(first?.role === "system" ? first.content : "");
        return params;
      },
    },
  });
  await drafts(
    model,
    DraftRequest.parse({ brief: "Jazz night poster", pageId: "p", page: { w: 1080, h: 1350 } }),
  );
  expect(systems.length).toBeGreaterThan(0);
  for (const s of systems) expect(s).toMatch(/"pageId":"[^"]+","page":\{"w":1080,"h":1350\}/);
});
