import type { LanguageModelV4Prompt, LanguageModelV4StreamPart } from "@ai-sdk/provider";
import { ReadDocResult } from "@arture/ai-client/tools";
import { simulateReadableStream } from "ai";
import { MockLanguageModelV4 } from "ai/test";

const usage = {
  inputTokens: { total: 0, noCache: 0, cacheRead: undefined, cacheWrite: undefined },
  outputTokens: { total: 0, text: 0, reasoning: undefined },
};
const finish = (reason: "stop" | "tool-calls"): LanguageModelV4StreamPart => ({
  type: "finish",
  finishReason: { unified: reason, raw: undefined },
  usage,
});

function text(t: string): LanguageModelV4StreamPart[] {
  return [
    { type: "text-start", id: "t1" },
    ...t.split(/(?<= )/).map((delta) => ({ type: "text-delta" as const, id: "t1", delta })),
    { type: "text-end", id: "t1" },
    finish("stop"),
  ];
}

const call = (toolName: string, input: unknown): LanguageModelV4StreamPart[] => [
  {
    type: "tool-call",
    toolCallId: `call_${toolName}_${Date.now()}`,
    toolName,
    input: JSON.stringify(input),
  },
  finish("tool-calls"),
];

function lastUserText(prompt: LanguageModelV4Prompt) {
  for (let i = prompt.length - 1; i >= 0; i--) {
    const m = prompt[i]!;
    if (m.role === "user")
      return m.content
        .flatMap((p) => (p.type === "text" ? [p.text] : []))
        .join(" ")
        .trim();
  }
  return "";
}

// the step after the last tool result decides what the mock does next
export function nextStep(prompt: LanguageModelV4Prompt): LanguageModelV4StreamPart[] {
  const last = prompt[prompt.length - 1];
  const result =
    last?.role === "tool" ? last.content.find((p) => p.type === "tool-result") : undefined;
  if (!result) return call("read_doc", {});
  if (result.toolName === "read_doc") {
    const out = result.output;
    const doc = ReadDocResult.safeParse(out.type === "json" ? out.value : null);
    if (!doc.success) return text("I could not read the page, so I left it as it was.");
    const { pageId, page } = doc.data;
    const ask = lastUserText(prompt).slice(0, 120) || "Your idea";
    return call("apply_ops", {
      label: "Add note",
      ops: [
        {
          op: "create",
          id: "tmp_note",
          type: "text",
          parentId: pageId,
          textRole: "h2",
          text: ask,
          props: {
            name: "Note",
            x: Math.round(page.w * 0.1),
            y: Math.round(page.h * 0.1),
            w: Math.round(page.w * 0.8),
          },
        },
      ],
    });
  }
  return text(
    "I added your request to the page as a heading. This is the offline model, so it can only do that; with a live model connected I make the real design.",
  );
}

// deterministic agent for tests, ci and local dev without spend: read the page, add one text layer, report
export function scriptedModel() {
  return new MockLanguageModelV4({
    doStream: async ({ prompt }) => ({
      stream: simulateReadableStream({ chunkDelayInMs: 15, chunks: nextStep(prompt) }),
    }),
  });
}
