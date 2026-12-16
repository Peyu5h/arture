import { applyOps, Engine } from "@arture/engine";
import { expect, test } from "vitest";
import { DraftRequest, drafts } from "../src/drafts";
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
