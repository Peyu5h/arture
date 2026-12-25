import type { LanguageModelV4Prompt, LanguageModelV4StreamPart } from "@ai-sdk/provider";
import { Answers } from "@arture/ai-client/ask";
import { ReadDocResult } from "@arture/ai-client/tools";
import { simulateReadableStream } from "ai";
import { MockLanguageModelV4 } from "ai/test";
import { z } from "zod";

const Item = z.object({ id: z.string(), parent: z.string().nullable().optional() });
const Declined = z.object({ declined: z.literal(true) });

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

// streams the input like a live model does, so the editor can draw edits as they arrive
const streamed = (toolName: string, input: unknown): LanguageModelV4StreamPart[] => {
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

const thought = (t: string): LanguageModelV4StreamPart[] => [
  { type: "reasoning-start", id: "r1" },
  ...t.split(/(?<= )/).map((delta) => ({ type: "reasoning-delta" as const, id: "r1", delta })),
  { type: "reasoning-end", id: "r1" },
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

// read, plan, ask when the message is a question, add one heading, look at it, report
export function nextStep(prompt: LanguageModelV4Prompt): LanguageModelV4StreamPart[] {
  const done = results(prompt);
  const last = prompt.at(-1)?.role === "tool" ? done.at(-1) : undefined;
  const [first] = prompt;
  if (first?.role === "system" && first.content.includes("YOUR SLIDE"))
    return slideStep(first.content, last?.toolName);
  const ask = lastUserText(prompt).slice(0, 120) || "Your idea";
  if (!last)
    return [
      ...thought(`They want "${ask}" on the page. I will read it first, then add their words.`),
      ...call("read_doc", {}),
    ];
  if (/^clear\b/i.test(ask)) return clear(done, last);
  if (last.toolName === "read_doc")
    return call("show_plan", { title: "Add a note", steps: ["Read the page", "Add your words"] });
  if (last.toolName === "show_plan" && ask.endsWith("?"))
    return call("ask_user", {
      questions: [
        { q: "Which tone?", options: ["Bold", "Calm"], recommended: 0 },
        { q: "Which day is it on?", kind: "date" },
      ],
    });
  if (last.toolName === "show_plan" || last.toolName === "ask_user") {
    const read = done.find((r) => r.toolName === "read_doc")?.output;
    const doc = ReadDocResult.safeParse(read?.type === "json" ? read.value : null);
    if (!doc.success) return text("I could not read the page, so I left it as it was.");
    const answers = last.output.type === "json" ? Answers.safeParse(last.output.value) : null;
    const picked = answers?.success ? answers.data.answers.map((x) => [x.a].flat().join(" ")) : [];
    const { pageId, page } = doc.data;
    const more = /\banother page\b/i.test(ask);
    const parentId = more ? "tmp_page" : pageId;
    return streamed("apply_ops", {
      label: "Add note",
      ops: [
        ...(more ? [{ op: "create", id: "tmp_page", type: "page", props: {} }] : []),
        {
          op: "create",
          id: "tmp_note",
          type: "text",
          parentId,
          textRole: "h2",
          text: picked.length ? `${ask} (${picked.join(", ")})` : ask,
          props: {
            name: "Note",
            x: Math.round(page.w * 0.1),
            y: Math.round(page.h * 0.1),
            w: Math.round(page.w * 0.8),
          },
        },
        {
          op: "create",
          id: "tmp_rule",
          type: "rect",
          parentId,
          props: {
            name: "Rule",
            x: Math.round(page.w * 0.1),
            y: Math.round(page.h * 0.1) - 16,
            w: Math.round(page.w * 0.12),
            h: 6,
            fills: [{ t: "solid", color: "#c2410c" }],
          },
        },
      ],
    });
  }
  if (last.toolName === "apply_ops") return call("look", {});
  return text(
    "I added your request to the page as a heading. This is the offline model, so it can only do that; with a live model connected I make the real design.",
  );
}

// one slide of a deck: its title where its layout puts it, its numbers, a look
function slideStep(system: string, last?: string): LanguageModelV4StreamPart[] {
  if (last === "look") return text("Done.");
  if (last) return call("look", {});
  const line = (name: string) => system.match(new RegExp(`^${name}: (.*)$`, "m"))?.[1] ?? "";
  const pageId = system.match(/"pageId":"([^"]+)"/)?.[1] ?? "";
  const [low, chart] = [line("Laid out like this").length % 3, system.includes("draw_chart has")];
  const y = chart ? 110 : 110 + low * 130;
  const props = { name: "Title", x: 120, y, w: 1500, h: chart ? 260 : 460, size: chart ? 96 : 130 };
  const ops = [
    { op: "create", id: "tmp_title", type: "text", parentId: pageId, text: line("Title"), props },
  ];
  const drawn = streamed("apply_ops", { label: "Draw the slide", ops });
  if (!chart) return drawn;
  const box = { x: 120, y: 480, w: 1680, h: 480 };
  return [...drawn.slice(0, -1), ...call("draw_chart", box)];
}

// "clear ..." deletes every top-level layer, which waits for the user's approval
function clear(done: ReturnType<typeof results>, last: ReturnType<typeof results>[number]) {
  const json = (o: (typeof done)[number]["output"]) => (o.type === "json" ? o.value : null);
  if (last.toolName === "apply_ops")
    return text(
      Declined.safeParse(json(last.output)).success
        ? "I kept the page as it was."
        : "I cleared the page.",
    );
  const doc = ReadDocResult.safeParse(json(last.output));
  if (!doc.success) return text("I could not read the page, so I left it as it was.");
  const ids = doc.data.items.flatMap((i) => {
    const it = Item.safeParse(i);
    return it.success && it.data.parent === doc.data.pageId ? [it.data.id] : [];
  });
  if (!ids.length) return text("The page is already empty.");
  return call("apply_ops", {
    label: "Clear the page",
    ops: ids.map((id) => ({ op: "delete", id })),
  });
}

// deterministic agent for tests, ci and local dev without spend
export function scriptedModel() {
  return new MockLanguageModelV4({
    doStream: async ({ prompt }) => ({
      stream: simulateReadableStream({ chunkDelayInMs: 15, chunks: nextStep(prompt) }),
    }),
  });
}
