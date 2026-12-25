import { afterEach, expect, test, vi } from "vitest";
import { canHear, transcribe } from "../src/speech";

const live = {
  AI_LIVE: "1",
  AZURE_OPENAI_ENDPOINT: "https://ai.example/",
  AZURE_OPENAI_API_KEY: "k",
};
const groq = { AI_LIVE: "1", AI_ROLE_SPEECH: "groq:ears", GROQ_API_KEY: "g" };
const mock = { AI_ROLE_SPEECH: "mock" };

function wav(seconds: number, rate = 16_000, channels = 1) {
  const b = new DataView(new ArrayBuffer(44 + seconds * 32_000));
  b.setUint32(0, 0x52494646);
  b.setUint32(8, 0x57415645);
  b.setUint16(20, 1, true);
  b.setUint16(22, channels, true);
  b.setUint32(24, rate, true);
  b.setUint16(34, 16, true);
  return b.buffer as ArrayBuffer;
}
const plenty = { take: async () => true, takeHourly: async () => true };
const send = async (
  body: ArrayBuffer | string,
  env: Parameters<typeof transcribe>[1],
  mine = plenty,
  site = plenty,
) => {
  const req = new Request("https://agent.example/transcribe", { method: "POST", body });
  const r = await transcribe(req, env, mine, site);
  return { status: r.status, body: (await r.json()) as Record<string, unknown> };
};
const answers = (reply: () => Response) => {
  const fetch = vi.fn(async (_url: string, _init: RequestInit) => reply());
  vi.stubGlobal("fetch", fetch);
  return fetch;
};
afterEach(() => vi.unstubAllGlobals());

test("is offered only when a service can be reached", () => {
  expect(canHear({})).toBe(false);
  expect(canHear(live)).toBe(false);
  expect(canHear(mock)).toBe(true);
  expect(canHear(groq)).toBe(true);
  expect(canHear({ ...groq, GROQ_API_KEY: undefined } as never)).toBe(false);
  expect(canHear({ ...live, AI_ROLE_SPEECH: "azure:ears" })).toBe(true);
  expect(canHear({ ...live, AI_ROLE_SPEECH: "other:ears" })).toBe(false);
});

const heard = () =>
  Response.json({
    text: "Hello, there.",
    words: [
      { word: " Hello", start: 0.1, end: 0.4 },
      { word: "there", start: 0.5, end: 0.4 },
    ],
  });
const answer = {
  ok: true,
  text: "Hello, there.",
  words: [
    { text: "Hello", from: 0.1, to: 0.4 },
    { text: "there", from: 0.5, to: 0.5 },
  ],
};

test("asks one service for the time of every word", async () => {
  const fetch = answers(heard);
  expect((await send(wav(1), groq)).body).toEqual(answer);
  const [url, init] = fetch.mock.calls[0]!;
  expect(url).toBe("https://api.groq.com/openai/v1/audio/transcriptions");
  expect(init.headers).toEqual({ authorization: "Bearer g" });
  const form = init.body as FormData;
  expect(form.get("model")).toBe("ears");
  expect(form.get("response_format")).toBe("verbose_json");
  expect(form.getAll("timestamp_granularities[]")).toEqual(["word"]);
  expect((form.get("file") as File).size).toBe(32_044);
});

test("asks the other in the same way", async () => {
  const fetch = answers(heard);
  expect((await send(wav(1), { ...live, AI_ROLE_SPEECH: "azure:ears" })).body).toEqual(answer);
  const [url, init] = fetch.mock.calls[0]!;
  expect(url).toBe("https://ai.example/openai/v1/audio/transcriptions?api-version=preview");
  expect(init.headers).toEqual({ "api-key": "k" });
});

test("a service that fails or knows no word times is an answer", async () => {
  vi.spyOn(console, "warn").mockImplementation(() => {});
  answers(() => new Response("busy", { status: 429 }));
  expect(await send(wav(1), groq)).toEqual({
    status: 200,
    body: { ok: false, error: "The speech service answered 429" },
  });
  answers(() => Response.json({ text: "Hello" }));
  expect((await send(wav(1), groq)).body).toMatchObject({ ok: false });
  answers(() => Response.json({ text: "" }));
  expect((await send(wav(1), groq)).body).toEqual({ ok: true, text: "", words: [] });
});

test("the scripted answer calls no one, live or not", async () => {
  const fetch = answers(heard);
  const { body } = await send(wav(2), { ...groq, AI_LIVE: "0" });
  expect(body).toMatchObject({ ok: true, text: "Scripted words, not speech. They" });
  expect(body.words).toHaveLength(5);
  expect(fetch).not.toHaveBeenCalled();
});

test("only sound of a known length gets through, and only while there is allowance", async () => {
  const none = { take: async () => false, takeHourly: async () => false };
  expect((await send(wav(1), {})).status).toBe(503);
  expect((await send("RIFF and nothing", mock)).status).toBe(415);
  expect((await send(wav(1, 48_000), mock)).status).toBe(415);
  expect((await send(wav(1, 16_000, 2), mock)).status).toBe(415);
  expect((await send(wav(330), mock)).status).toBe(413);
  expect((await send(wav(1), mock, none)).status).toBe(429);
  expect((await send(wav(1), mock, plenty, none)).status).toBe(429);
});
