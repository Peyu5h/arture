import { afterEach, expect, test, vi } from "vitest";
import { library } from "@/server/library";

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

const ask = (q: string) => library.request(`/related?q=${encodeURIComponent(q)}`);
const keys = () => {
  vi.stubEnv("AZURE_OPENAI_ENDPOINT", "https://ai.example/");
  vi.stubEnv("AZURE_OPENAI_API_KEY", "k");
};

test("answers with ideas and shapes, and asks the model once per query", async () => {
  keys();
  const embedding = Array.from({ length: 1024 }, (_, i) => Math.sin(i) / 22);
  const fetch = vi.fn(async (_url: string, _init: RequestInit) =>
    Response.json({ data: [{ embedding }] }),
  );
  vi.stubGlobal("fetch", fetch);
  const r = await ask("Romantic dinner");
  const body = (await r.json()) as { ok: boolean; ideas: unknown[]; shapes: unknown[] };
  expect(body.ok).toBe(true);
  expect(body.ideas.length).toBeGreaterThan(20);
  expect(body.shapes.length).toBeGreaterThan(10);
  expect(r.headers.get("cache-control")).toContain("s-maxage");
  expect(fetch.mock.calls[0]![0]).toBe("https://ai.example/openai/v1/embeddings");
  expect(String(fetch.mock.calls[0]![1].body)).toContain('"romantic dinner:"');
  await ask("romantic dinner ");
  expect(fetch).toHaveBeenCalledTimes(1);
});

test("without a key it says so, calls nothing and is not cached", async () => {
  vi.stubEnv("AZURE_OPENAI_ENDPOINT", "");
  const fetch = vi.fn();
  vi.stubGlobal("fetch", fetch);
  const r = await ask("speed");
  expect(r.status).toBe(200);
  expect(await r.json()).toMatchObject({ ok: false });
  expect(r.headers.get("cache-control")).toBeNull();
  expect(fetch).not.toHaveBeenCalled();
});

test("a failing model is an answer, not an error, and never leaks the key", async () => {
  keys();
  vi.stubGlobal(
    "fetch",
    vi.fn(async () => new Response("no", { status: 429 })),
  );
  const r = await ask("danger");
  expect(r.status).toBe(200);
  expect(await r.json()).toEqual({ ok: false, error: "embeddings 429" });
});

test("refuses empty and endless queries", async () => {
  expect((await ask(" ")).status).toBe(400);
  expect((await ask("x".repeat(81))).status).toBe(400);
});
