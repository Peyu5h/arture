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

test("a fallback role wraps the worker, and is skipped when unset or the same", () => {
  const env = {
    AI_LIVE: "1",
    AI_ROLE_WORKER: "azure:gpt-5.4-mini",
    AZURE_OPENAI_ENDPOINT: "https://example.invalid",
    AZURE_OPENAI_API_KEY: "k",
  };
  expect(resolveModel("worker", env)).toMatchObject({ ok: true, id: "azure:gpt-5.4-mini" });
  expect(resolveModel("worker", { ...env, AI_ROLE_FALLBACK: "azure:gpt-4.1-mini" })).toMatchObject({
    ok: true,
    id: "azure:gpt-5.4-mini>azure:gpt-4.1-mini",
  });
  expect(resolveModel("worker", { ...env, AI_ROLE_FALLBACK: "azure:gpt-5.4-mini" })).toMatchObject({
    ok: true,
    id: "azure:gpt-5.4-mini",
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
  parts.find((p) => p.type === "tool-call") as { type: string; toolName: string; input: string };

test("the mock reads, plans, adds the request as a heading, looks, then reports", () => {
  const first = nextStep([user]);
  expect(first[0]?.type).toBe("reasoning-start");
  expect(firstCall(first).toolName).toBe("read_doc");
  const read = [user, result("read_doc", doc)];
  expect(firstCall(nextStep(read)).toolName).toBe("show_plan");
  const planned = [...read, result("show_plan", { ok: true })];
  const add = firstCall(nextStep(planned));
  expect(add.toolName).toBe("apply_ops");
  // edits stream in as input deltas before the call
  expect(nextStep(planned).filter((p) => p.type === "tool-input-delta").length).toBeGreaterThan(5);
  expect(JSON.parse(add.input).ops[0]).toMatchObject({
    parentId: "p1",
    text: "Diwali sale at my bakery",
    props: { x: 100, w: 800 },
  });
  const added = [...planned, result("apply_ops", { ok: true })];
  expect(firstCall(nextStep(added)).toolName).toBe("look");
  const end = nextStep([...added, result("look", { ok: true })]);
  expect(end.some((p) => p.type === "text-delta")).toBe(true);
  expect(end.at(-1)).toMatchObject({ type: "finish", finishReason: { unified: "stop" } });
});

test("a question makes the mock ask, and the answer lands in the heading", () => {
  const q: typeof user = { role: "user", content: [{ type: "text", text: "Diwali sale?" }] };
  const planned = [q, result("read_doc", doc), result("show_plan", { ok: true })];
  expect(firstCall(nextStep(planned)).toolName).toBe("ask_user");
  const answers = [
    { q: "Which tone?", a: "Calm" },
    { q: "Which day is it on?", a: "2026-11-08" },
  ];
  const add = firstCall(nextStep([...planned, result("ask_user", { ok: true, answers })]));
  expect(JSON.parse(add.input).ops[0].text).toBe("Diwali sale? (Calm, 2026-11-08)");
});

test("clear deletes the top-level layers and reports a decline", () => {
  const ask: LanguageModelV4Prompt[number] = {
    role: "user",
    content: [{ type: "text", text: "clear the page" }],
  };
  const items = [
    { id: "a", parent: "p1" },
    { id: "b", parent: "a" },
  ];
  const del = firstCall(nextStep([ask, result("read_doc", { ...doc, items })]));
  expect(del.toolName).toBe("apply_ops");
  expect(JSON.parse(del.input).ops).toEqual([{ op: "delete", id: "a" }]);
  const declined = [ask, result("read_doc", doc), result("apply_ops", { declined: true })];
  const said = nextStep(declined).flatMap((p) => (p.type === "text-delta" ? [p.delta] : []));
  expect(said.join("")).toBe("I kept the page as it was.");
});
