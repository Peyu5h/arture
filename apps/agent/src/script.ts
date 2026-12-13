import type { LanguageModelV4Prompt, LanguageModelV4StreamPart } from "@ai-sdk/provider";
import { ReadDocResult } from "@arture/ai-client/tools";
import { simulateReadableStream } from "ai";
import { MockLanguageModelV4 } from "ai/test";
import { z } from "zod";

const Answer = z.object({ answer: z.string() });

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

const results = (prompt: LanguageModelV4Prompt) =>
  prompt.flatMap((m) =>
    m.role === "tool" ? m.content.flatMap((p) => (p.type === "tool-result" ? [p] : [])) : [],
  );

// read, plan, ask when the message is a question, add one heading, report
export function nextStep(prompt: LanguageModelV4Prompt): LanguageModelV4StreamPart[] {
  const done = results(prompt);
  const last = prompt.at(-1)?.role === "tool" ? done.at(-1) : undefined;
  const ask = lastUserText(prompt).slice(0, 120) || "Your idea";
  if (!last) return call("read_doc", {});
  if (last.toolName === "read_doc")
    return call("show_plan", { title: "Add a note", steps: ["Read the page", "Add your words"] });
  if (last.toolName === "show_plan" && ask.endsWith("?"))
    return call("ask_user", {
      question: "Which tone?",
      options: ["Bold", "Calm"],
      recommended: 0,
    });
  if (last.toolName === "show_plan" || last.toolName === "ask_user") {
    const read = done.find((r) => r.toolName === "read_doc")?.output;
    const doc = ReadDocResult.safeParse(read?.type === "json" ? read.value : null);
    if (!doc.success) return text("I could not read the page, so I left it as it was.");
    const answer = last.output.type === "json" ? Answer.safeParse(last.output.value) : null;
    const { pageId, page } = doc.data;
    return call("apply_ops", {
      label: "Add note",
      ops: [
        {
          op: "create",
          id: "tmp_note",
          type: "text",
          parentId: pageId,
          textRole: "h2",
          text: answer?.success ? `${ask} (${answer.data.answer})` : ask,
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

// deterministic agent for tests, ci and local dev without spend
export function scriptedModel() {
  return new MockLanguageModelV4({
    doStream: async ({ prompt }) => ({
      stream: simulateReadableStream({ chunkDelayInMs: 15, chunks: nextStep(prompt) }),
    }),
  });
}
