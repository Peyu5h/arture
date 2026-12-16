import { generateText, streamText } from "ai";
import { MockLanguageModelV4, simulateReadableStream } from "ai/test";
import { describe, expect, it } from "vitest";
import { withFallback } from "../src/models";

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
