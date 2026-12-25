import { Chat } from "@ai-sdk/react";
import { type Direction, liveBatch, runTool as run } from "@arture/ai-client";
import { Engine } from "@arture/engine";
import {
  DefaultChatTransport,
  getToolName,
  isToolUIPart,
  lastAssistantMessageIsCompleteWithToolCalls,
  type UIMessage,
} from "ai";
import { ensureFont } from "@/lib/font-catalogue";
import { agentFetch, type Line } from "./draft-line";
import { inOrder } from "./in-order";
import type { Work } from "./look";
import { doing } from "./run";
import { perform, host as tools } from "./tools";

export type Designer = {
  engine: Engine;
  page: string;
  chat: Chat<UIMessage>;
  // failed a moment ago and about to go on by itself
  trying: boolean;
  start: () => void;
  // goes on from the last thing that worked
  again: () => void;
  // shows a batch while it is still being written
  draw: (messages: UIMessage[]) => void;
  stop: () => void;
};
export type Draft = Designer & { direction: Direction };
// what somebody is asked to make
export type Task = {
  path: "/draft" | "/slide";
  // sent with every step, beside the conversation
  body: object;
  ask: UIMessage["parts"];
  // the typefaces it will measure with
  faces: string[];
  // holds the work against more than its own words
  work?: Work;
  before?: (tool: string) => void;
  // has the last word on what a tool gives back
  after?: (tool: string, output: unknown) => unknown;
};

// what a failed step left half done is dropped, so the next one starts from a finished one
export function settled(messages: UIMessage[]) {
  const last = messages.at(-1);
  if (last?.role !== "assistant") return messages;
  const at = last.parts.findLastIndex((p) => isToolUIPart(p) && p.state === "output-available");
  const parts = last.parts.slice(0, at + 1);
  return [...messages.slice(0, -1), ...(parts.length ? [{ ...last, parts }] : [])];
}

// one agent with its own page: the same tools as the dock, on a design nobody has yet
export function designer(
  at: Line | Promise<Line>,
  engine: Engine,
  page: string,
  task: Task,
): Designer {
  const doc = run(engine, page, "read_doc", {});
  const line = inOrder();
  const lives = new Map<string, ReturnType<typeof liveBatch>>();
  const over = new Set<string>();
  // one failure on the way is not worth bothering anyone with
  let spare = 1;
  let stopped = false;
  let failed = false;
  let timer: ReturnType<typeof setTimeout> | undefined;
  const chat: Chat<UIMessage> = new Chat<UIMessage>({
    transport: new DefaultChatTransport({
      api: task.path,
      fetch: agentFetch(at),
      prepareSendMessagesRequest: ({ messages }) => {
        const again = failed;
        failed = false;
        return { body: { ...task.body, doc, messages, again } };
      },
    }),
    sendAutomaticallyWhen: (o) => !stopped && lastAssistantMessageIsCompleteWithToolCalls(o),
    onToolCall: ({ toolCall: { toolName: tool, toolCallId, input } }) => {
      const live = lives.get(toolCallId);
      lives.delete(toolCallId);
      over.add(toolCallId);
      // not awaited: the chat waits for this callback before it takes the result
      void line(async () => {
        task.before?.(tool);
        const output = await perform(engine, page, { name: tool, input }, { ...task.work, live });
        return (await task.after?.(tool, output)) ?? output;
      }).then((output) => chat.addToolOutput({ tool, toolCallId, output }));
    },
    onError: () => {
      failed = true;
      me.trying = !stopped && spare-- > 0;
      if (me.trying) timer = setTimeout(me.again, 1200);
    },
  });
  const me: Designer = {
    engine,
    page,
    chat,
    trying: false,
    again() {
      stopped = false;
      for (const [id, live] of lives) {
        over.add(id);
        live.cancel();
      }
      lives.clear();
      chat.messages = settled(chat.messages);
      void chat.sendMessage();
      // the old error stands until the new request is out, and must not count until then
      me.trying = false;
    },
    start() {
      for (const f of task.faces) void ensureFont(f);
      void chat.sendMessage({ role: "user", parts: task.ask });
    },
    draw(messages) {
      for (const p of messages.at(-1)?.parts ?? []) {
        if (!isToolUIPart(p) || getToolName(p) !== "apply_ops" || p.state !== "input-streaming")
          continue;
        if (over.has(p.toolCallId)) continue;
        const live = lives.get(p.toolCallId) ?? liveBatch(engine, page, tools());
        lives.set(p.toolCallId, live);
        live.push(p.input);
      }
    },
    stop() {
      clearTimeout(timer);
      stopped = true;
      void chat.stop();
    },
  };
  return me;
}

// one of the three who answer the same brief, each on a page nobody else has
export function drafter(
  at: Line,
  direction: Direction,
  brief: string,
  size: { w: number; h: number },
): Draft {
  const engine = new Engine();
  const page = engine.addPage(size.w, size.h, direction.colours[0] ?? "#ffffff");
  const me = designer(at, engine, page, {
    path: "/draft",
    body: { direction },
    ask: [{ type: "text", text: brief }],
    faces: [direction.face],
    work: { request: brief, known: brief, fresh: true },
  });
  return Object.assign(me, { direction });
}

// what a designer is doing now, null once it has stopped, and whether there is something to see
export function stateOf(
  d: Pick<Designer, "engine" | "page" | "trying">,
  messages: UIMessage[],
  state: string,
  error?: unknown,
) {
  const drawn = d.engine.store.childIds(d.page).length > 0;
  const last = messages.at(-1);
  const tool = last?.role === "assistant" ? last.parts.findLast(isToolUIPart) : undefined;
  const between =
    tool?.state === "input-available" || lastAssistantMessageIsCompleteWithToolCalls({ messages });
  const over =
    (error && !d.trying) || (state === "ready" && last?.role === "assistant" && !between);
  return { drawn, doing: over ? null : tool ? doing(getToolName(tool), tool.input) : "Thinking" };
}
