import { streamText } from "ai";
import { expect, test } from "vitest";
import { resolveModel } from "../src/model";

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
    error: "AI_GATEWAY_API_KEY is not set",
  });
  expect(resolveModel("router", { AI_LIVE: "1", AI_ROLE_ROUTER: "acme:m1" })).toMatchObject({
    ok: false,
  });
});

test("mock model streams the hello reply", async () => {
  const r = resolveModel("worker", {});
  if (!r.ok) throw new Error(r.error);
  const result = streamText({ model: r.model, prompt: "hi" });
  expect(await result.text).toContain("Hello from Arture");
});
