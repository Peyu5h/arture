import { houseDirections } from "@arture/ai-client";
import type { UIMessage } from "ai";
import { afterEach, expect, it, vi } from "vitest";
import { settled, stateOf } from "../../src/editor/ask/designer";
import { agentFetch, direct } from "../../src/editor/ask/draft-line";

vi.mock("../../src/editor/ask/ticket", () => ({ agentTicket: async () => ({ ticket: "t" }) }));
afterEach(() => vi.unstubAllGlobals());

const at = { host: "localhost:1", docId: "d" };
const page = { w: 1080, h: 1080 };
const told = houseDirections().map((d, i) => ({ ...d, name: `Told ${i}` }));
const json = JSON.stringify({ w: 1080, h: 1350, directions: told });

// an answer that arrives in pieces, and may break off or go quiet
const answer = (pieces: string[], end: "close" | "break" | "hang" = "close") =>
  vi.stubGlobal("fetch", async (_: string, init: RequestInit) => {
    const body = new ReadableStream({
      start(c) {
        for (const p of pieces) c.enqueue(new TextEncoder().encode(p));
        if (end === "close") c.close();
        init.signal?.addEventListener("abort", () => c.error(init.signal?.reason));
      },
      pull(c) {
        if (end === "break") c.error(new Error("network"));
      },
    });
    return new Response(body);
  });
const ask = async (signal = new AbortController().signal) => {
  const got: string[] = [];
  await direct(
    at,
    { brief: "Jazz", page, seen: [] },
    (d, s) => got.push(`${d.name} ${s.h}`),
    signal,
  );
  return got;
};

it("takes the directions of the director with the shape of the page", async () => {
  answer(json.match(/[\s\S]{1,50}/g)!);
  expect(await ask()).toEqual(["Told 0 1350", "Told 1 1350", "Told 2 1350"]);
});

it("three come whatever happens to the director", async () => {
  const house = houseDirections().map((d) => d.name);
  const half = json.slice(0, json.indexOf("Told 1") + 20);
  answer([half], "break");
  expect(await ask()).toEqual(["Told 0 1350", `${house[1]} 1350`, `${house[2]} 1350`]);
  vi.stubGlobal("fetch", async () => new Response("no", { status: 503 }));
  expect(await ask()).toEqual(house.map((n) => `${n} 1080`));
});

it("asks nobody anything more once it is called off", async () => {
  const quit = new AbortController();
  answer([json.slice(0, 40)], "hang");
  setTimeout(() => quit.abort(), 10);
  expect(await ask(quit.signal)).toEqual([]);
});

it("an answer that goes quiet fails instead of lasting for ever", async () => {
  answer(["a"], "hang");
  const r = await agentFetch(at, 30)("/draft", {});
  await expect(r.text()).rejects.toThrow("timed out");
});

const part = (state: string, name = "apply_ops") =>
  ({ type: `tool-${name}`, toolCallId: state, state, input: {}, output: {} }) as never;
const chat = (...parts: never[]): UIMessage[] => [
  { id: "u", role: "user", parts: [{ type: "text", text: "Jazz" }] },
  ...(parts.length ? [{ id: "a", role: "assistant" as const, parts }] : []),
];
const said = { type: "text", text: "Done" } as never;

it("what a broken step left half done is dropped before going on", () => {
  const ok = part("output-available");
  expect(settled(chat(ok, part("input-streaming")))).toEqual(chat(ok));
  expect(settled(chat(part("input-streaming")))).toEqual(chat());
  expect(settled(chat())).toEqual(chat());
});

it("a draft is busy until its designer has stopped or given up", () => {
  const d = {
    engine: { store: { childIds: () => ["x"] } } as never,
    page: "p",
    trying: false,
  };
  const doing = (m: UIMessage[], state: string, error?: Error) => stateOf(d, m, state, error).doing;
  expect(doing(chat(), "submitted")).toBe("Thinking");
  expect(doing(chat(part("input-available", "look")), "ready")).toBe("Checking how it looks");
  expect(doing(chat(part("output-available"), said), "ready")).toBeNull();
  expect(doing(chat(part("input-streaming")), "error", new Error("x"))).toBeNull();
  d.trying = true;
  expect(doing(chat(part("input-streaming")), "error", new Error("x"))).toBe("Drawing");
});
