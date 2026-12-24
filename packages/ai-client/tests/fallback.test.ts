import { generateText, streamText } from "ai";
import { MockLanguageModelV4, simulateReadableStream } from "ai/test";
import { describe, expect, it } from "vitest";
import { endsTalk, withFallback } from "../src/models";

const usage = {
  inputTokens: { total: 1, noCache: 1, cacheRead: 0, cacheWrite: 0 },
  outputTokens: { total: 1, text: 1, reasoning: 0 },
};
const backup = new MockLanguageModelV4({
  doGenerate: async () => ({
    content: [{ type: "text", text: "from backup" }],
    finishReason: { unified: "stop", raw: "stop" },
    usage,
    warnings: [],
  }),
  doStream: async () => ({
    stream: simulateReadableStream({
      chunks: [
        { type: "text-start", id: "t" },
        { type: "text-delta", id: "t", delta: "from backup" },
        { type: "text-end", id: "t" },
        { type: "finish", finishReason: { unified: "stop", raw: "stop" }, usage },
      ],
    }),
  }),
});
const broken = new MockLanguageModelV4({
  doGenerate: async () => {
    throw new Error("503 from the main deployment");
  },
  doStream: async () => {
    throw new Error("503 from the main deployment");
  },
});

describe("fallback model", () => {
  it("answers when the main model fails, and says so", async () => {
    const seen: unknown[] = [];
    const model = withFallback(broken, backup, (e) => seen.push(e));
    const g = await generateText({ model, prompt: "hi", maxRetries: 0 });
    expect(g.text).toBe("from backup");
    const s = streamText({ model, prompt: "hi", maxRetries: 0 });
    expect(await s.text).toBe("from backup");
    expect(seen).toHaveLength(2);
  });
});

describe("a model that only talks", () => {
  type Part = Parameters<typeof simulateReadableStream>[0]["chunks"][number];
  const say = (kind: "text" | "reasoning", n: number): Part[] =>
    Array.from({ length: n }, (_, i) => [
      { type: `${kind}-start`, id: `${kind}${i}` },
      { type: `${kind}-delta`, id: `${kind}${i}`, delta: "Done. " },
      { type: `${kind}-end`, id: `${kind}${i}` },
    ]).flat();
  const finish = { type: "finish", finishReason: { unified: "stop", raw: "stop" }, usage };
  const run = async (...chunks: Part[]) => {
    const model = endsTalk(
      new MockLanguageModelV4({
        doStream: async () => ({ stream: simulateReadableStream({ chunks }) as never }),
      }),
    );
    const s = streamText({ model, prompt: "hi", maxRetries: 0 });
    return { text: await s.text, reason: await s.rawFinishReason };
  };

  it("is ended after a few remarks, or many thoughts", async () => {
    expect(await run(...say("text", 900), finish)).toEqual({
      text: "Done. ".repeat(4),
      reason: "talk",
    });
    expect(await run(...say("reasoning", 900), finish)).toMatchObject({ reason: "talk" });
  });

  it("is left alone while it thinks and answers", async () => {
    const out = await run(...say("reasoning", 22), ...say("text", 2), finish);
    expect(out).toEqual({ text: "Done. Done. ", reason: "stop" });
  });
});
