import { expect, test } from "vitest";
import { DraftRequest, draftPrompt } from "../src/draft";

const doc = { pageId: "p1", page: { w: 1080, h: 1350 }, items: [] };
const messages = [{ id: "u", role: "user", parts: [{ type: "text", text: "Jazz night" }] }];

test("each designer gets the page and a different starting point after the same fixed prompt", () => {
  const prompts = (["type", "photo", "drawn"] as const).map((approach) =>
    draftPrompt(DraftRequest.parse({ approach, doc, messages })),
  );
  expect(new Set(prompts).size).toBe(3);
  for (const p of prompts) expect(p).toContain('"pageId":"p1"');
  const shared = prompts[0]!.indexOf("You are one of three designers");
  expect(new Set(prompts.map((p) => p.slice(0, shared))).size).toBe(1);
});

test("a draft step without a page, a known approach or real messages is refused", () => {
  const ok = { approach: "type", doc, messages };
  expect(DraftRequest.safeParse(ok).success).toBe(true);
  expect(DraftRequest.safeParse({ ...ok, approach: "bold" }).success).toBe(false);
  expect(DraftRequest.safeParse({ ...ok, doc: {} }).success).toBe(false);
  expect(DraftRequest.safeParse({ ...ok, messages: [{ role: "user" }] }).success).toBe(false);
  expect(DraftRequest.safeParse({ ...ok, messages: Array(5).fill(messages[0]) }).success).toBe(
    false,
  );
});
