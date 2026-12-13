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

const doc = { pageId: "p1", page: { w: 1000, h: 500 }, items: [] };
const firstCall = (parts: ReturnType<typeof nextStep>) =>
  parts[0] as { type: string; toolName: string; input: string };

test("the mock reads, plans, adds the request as a heading, then reports", () => {
  expect(firstCall(nextStep([user])).toolName).toBe("read_doc");
  const read = [user, result("read_doc", doc)];
  expect(firstCall(nextStep(read)).toolName).toBe("show_plan");
  const planned = [...read, result("show_plan", { ok: true })];
  const add = firstCall(nextStep(planned));
  expect(add.toolName).toBe("apply_ops");
  expect(JSON.parse(add.input).ops[0]).toMatchObject({
    parentId: "p1",
    text: "Diwali sale at my bakery",
    props: { x: 100, w: 800 },
  });
  const end = nextStep([...planned, result("apply_ops", { ok: true })]);
  expect(end.some((p) => p.type === "text-delta")).toBe(true);
  expect(end.at(-1)).toMatchObject({ type: "finish", finishReason: { unified: "stop" } });
});

test("a question makes the mock ask, and the answer lands in the heading", () => {
  const q: typeof user = { role: "user", content: [{ type: "text", text: "Diwali sale?" }] };
  const planned = [q, result("read_doc", doc), result("show_plan", { ok: true })];
  expect(firstCall(nextStep(planned)).toolName).toBe("ask_user");
  const add = firstCall(nextStep([...planned, result("ask_user", { ok: true, answer: "Calm" })]));
  expect(JSON.parse(add.input).ops[0].text).toBe("Diwali sale? (Calm)");
});
