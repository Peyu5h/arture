import type { LanguageModelV4Prompt } from "@ai-sdk/provider";
import { expect, test } from "vitest";
import { resolveModel } from "../src/model";
import { nextStep } from "../src/script";

test("without AI_LIVE every role is the mock model", () => {
  const r = resolveModel("worker", {
    AI_ROLE_WORKER: "gateway:openai/gpt-5-mini",
    AI_GATEWAY_API_KEY: "k",
  });
  expect(r).toMatchObject({ ok: true, id: "mock" });
});

test("live gateway roles need a key and unknown providers return a readable error", () => {
  expect(
    resolveModel("worker", { AI_LIVE: "1", AI_ROLE_WORKER: "gateway:openai/gpt-5-mini" }),
  ).toEqual({
    ok: false,
    error: "AI_GATEWAY_API_KEY is not set (role worker)",
  });
  expect(resolveModel("router", { AI_LIVE: "1", AI_ROLE_ROUTER: "acme:m1" })).toMatchObject({
    ok: false,
  });
});

const user: LanguageModelV4Prompt[number] = {
  role: "user",
  content: [{ type: "text", text: "Diwali sale at my bakery" }],
};
const result = (toolName: string, value: unknown): LanguageModelV4Prompt[number] => ({
  role: "tool",
  content: [
    {
      type: "tool-result",
      toolCallId: "c1",
      toolName,
      output: { type: "json", value: value as never },
    },
  ],
});

test("google roles run on the gemini key", () => {
  const env = { AI_LIVE: "1", AI_ROLE_WORKER: "google:gemini-2.5-flash" };
  expect(resolveModel("worker", env)).toMatchObject({ ok: false });
  expect(resolveModel("worker", { ...env, GEMINI_API_KEY: "k" })).toMatchObject({
    ok: true,
    id: "google:gemini-2.5-flash",
  });
});

test("the mock reads the page, adds the request as a heading, then reports", () => {
  const first = nextStep([user]);
  expect(first[0]).toMatchObject({ type: "tool-call", toolName: "read_doc" });

  const doc = { pageId: "p1", page: { w: 1000, h: 500 }, items: [] };
  const second = nextStep([user, result("read_doc", doc)]);
  expect(second[0]).toMatchObject({ type: "tool-call", toolName: "apply_ops" });
  const batch = JSON.parse((second[0] as { input: string }).input);
  expect(batch.ops[0]).toMatchObject({
    parentId: "p1",
    text: "Diwali sale at my bakery",
    props: { x: 100, w: 800 },
  });

  const third = nextStep([user, result("read_doc", doc), result("apply_ops", { ok: true })]);
  expect(third.some((p) => p.type === "text-delta")).toBe(true);
  expect(third.at(-1)).toMatchObject({ type: "finish", finishReason: { unified: "stop" } });
});
