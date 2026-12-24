import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { library } from "@/server/library";

beforeEach(() => {
  vi.stubEnv("AGENT_HOST", "agent.example");
  vi.stubEnv("WS_TICKET_SECRET", "s");
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});
const ask = (q: string) => library.request(`/related?q=${encodeURIComponent(q)}`);
const agent = (reply: () => Response | Promise<Response>) => {
  const fetch = vi.fn(async (_url: string) => reply());
  vi.stubGlobal("fetch", fetch);
  return fetch;
};

test("asks the agent with a ticket and keeps a good answer at the edge", async () => {
  const fetch = agent(() => Response.json({ ok: true, ideas: [], shapes: [] }));
  const r = await ask("Romantic dinner ");
  expect(await r.json()).toMatchObject({ ok: true });
  expect(r.headers.get("cache-control")).toContain("s-maxage");
  const url = new URL(fetch.mock.calls[0]![0]);
  expect(url.origin + url.pathname).toBe("https://agent.example/related");
  expect(url.searchParams.get("q")).toBe("romantic dinner");
  expect(url.searchParams.get("ticket")).toMatch(/^library\./);
});

test("a failure is an answer nobody keeps", async () => {
  agent(() => Response.json({ ok: false, error: "embeddings 429" }));
  const r = await ask("danger");
  expect(r.status).toBe(200);
  expect(await r.json()).toMatchObject({ ok: false });
  expect(r.headers.get("cache-control")).toBeNull();
  agent(() => Promise.reject(new Error("down")));
  expect(await (await ask("danger")).json()).toMatchObject({ ok: false });
});

test("refuses empty and endless queries", async () => {
  expect((await ask(" ")).status).toBe(400);
  expect((await ask("x".repeat(81))).status).toBe(400);
});
