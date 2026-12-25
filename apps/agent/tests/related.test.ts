import { afterEach, expect, test, vi } from "vitest";
import { relatedTo } from "../src/related";

const env = {
  AI_LIVE: "1",
  AZURE_OPENAI_ENDPOINT: "https://ai.example/",
  AZURE_OPENAI_API_KEY: "k",
};
const model = (reply: () => Response) => {
  const fetch = vi.fn(async (_url: string, _init: RequestInit) => reply());
  vi.stubGlobal("fetch", fetch);
  return fetch;
};
afterEach(() => vi.unstubAllGlobals());

test("answers with ideas, shapes and templates", async () => {
  const embedding = Array.from({ length: 1024 }, (_, i) => Math.sin(i) / 22);
  const fetch = model(() => Response.json({ data: [{ embedding }] }));
  const r = await relatedTo("Romantic dinner ", env);
  const body = (await r.json()) as {
    ok: boolean;
    ideas: unknown[];
    shapes: unknown[];
    templates: unknown[];
  };
  expect(body.ok).toBe(true);
  expect(body.ideas.length).toBeGreaterThan(20);
  expect(body.shapes.length).toBeGreaterThan(10);
  expect(body.templates).toHaveLength(12);
  expect(fetch.mock.calls[0]![0]).toBe("https://ai.example/openai/v1/embeddings");
  expect(String(fetch.mock.calls[0]![1].body)).toContain('"romantic dinner:"');
});

test("calls no model unless live", async () => {
  const fetch = model(() => new Response());
  const r = await relatedTo("speed", { ...env, AI_LIVE: "0" });
  expect(await r.json()).toEqual({ ok: false, error: "no embedding model" });
  expect(fetch).not.toHaveBeenCalled();
});

test("a failing model is an answer, not an error", async () => {
  model(() => new Response("no", { status: 429 }));
  const r = await relatedTo("danger", env);
  expect(r.status).toBe(200);
  expect(await r.json()).toEqual({ ok: false, error: "embeddings 429" });
});

test("refuses empty and endless queries", async () => {
  expect((await relatedTo(null, env)).status).toBe(400);
  expect((await relatedTo("x".repeat(81), env)).status).toBe(400);
});
