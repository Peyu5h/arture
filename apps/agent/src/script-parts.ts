import type { LanguageModelV4Prompt, LanguageModelV4StreamPart } from "@ai-sdk/provider";

const usage = {
  inputTokens: { total: 0, noCache: 0, cacheRead: undefined, cacheWrite: undefined },
  outputTokens: { total: 0, text: 0, reasoning: undefined },
};
const finish = (reason: "stop" | "tool-calls"): LanguageModelV4StreamPart => ({
  type: "finish",
  finishReason: { unified: reason, raw: undefined },
  usage,
});

export function text(t: string): LanguageModelV4StreamPart[] {
  return [
    { type: "text-start", id: "t1" },
    ...t.split(/(?<= )/).map((delta) => ({ type: "text-delta" as const, id: "t1", delta })),
    { type: "text-end", id: "t1" },
    finish("stop"),
  ];
}

export const call = (toolName: string, input: unknown): LanguageModelV4StreamPart[] => [
  {
    type: "tool-call",
    toolCallId: `call_${toolName}_${Date.now()}`,
    toolName,
    input: JSON.stringify(input),
  },
  finish("tool-calls"),
];

// streams the input like a live model does, so the editor can draw edits as they arrive
export const streamed = (toolName: string, input: unknown): LanguageModelV4StreamPart[] => {
  const id = `call_${toolName}_${Date.now()}`;
  const json = JSON.stringify(input);
  const deltas = json.match(/[\s\S]{1,24}/g) ?? [];
  return [
    { type: "tool-input-start", id, toolName },
    ...deltas.map((delta) => ({ type: "tool-input-delta" as const, id, delta })),
    { type: "tool-input-end", id },
    { type: "tool-call", toolCallId: id, toolName, input: json },
    finish("tool-calls"),
  ];
};

export const thought = (t: string): LanguageModelV4StreamPart[] => [
  { type: "reasoning-start", id: "r1" },
  ...t.split(/(?<= )/).map((delta) => ({ type: "reasoning-delta" as const, id: "r1", delta })),
  { type: "reasoning-end", id: "r1" },
];

export function lastUserText(prompt: LanguageModelV4Prompt) {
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

export const results = (prompt: LanguageModelV4Prompt) =>
  prompt.flatMap((m) =>
    m.role === "tool" ? m.content.flatMap((p) => (p.type === "tool-result" ? [p] : [])) : [],
  );

// what a tool in the browser answered; beside a picture it comes as text
export function json({ output }: ReturnType<typeof results>[number]) {
  if (output.type === "json") return output.value;
  const said = output.type === "content" ? output.value.find((p) => p.type === "text") : undefined;
  return said ? JSON.parse(said.text) : null;
}
