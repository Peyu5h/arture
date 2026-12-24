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
import { doing } from "./run";
import { inOrder, perform, host as tools } from "./tools";

export type Designer = {
  direction: Direction;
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
  at: Line,
  direction: Direction,
  brief: string,
  size: { w: number; h: number },
): Designer {
  const engine = new Engine();
  const page = engine.addPage(size.w, size.h, direction.colours[0] ?? "#ffffff");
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
      api: "/draft",
      fetch: agentFetch(at),
      prepareSendMessagesRequest: ({ messages }) => {
        const again = failed;
        failed = false;
        return { body: { direction, doc, messages, again } };
      },
    }),
    sendAutomaticallyWhen: (o) => !stopped && lastAssistantMessageIsCompleteWithToolCalls(o),
    onToolCall: ({ toolCall: { toolName: tool, toolCallId, input } }) => {
      const live = lives.get(toolCallId);
      lives.delete(toolCallId);
      over.add(toolCallId);
      // not awaited: the chat waits for this callback before it takes the result
      void line(() => perform(engine, page, { name: tool, input }, { live, request: brief })).then(
        (output) => chat.addToolOutput({ tool, toolCallId, output }),
      );
    },
    onError: () => {
      failed = true;
      me.trying = !stopped && spare-- > 0;
      if (me.trying) timer = setTimeout(me.again, 1200);
    },
  });
  const me: Designer = {
    direction,
    engine,
    page,
    chat,
    trying: false,
    again() {
      me.trying = false;
      stopped = false;
      for (const [id, live] of lives) {
        over.add(id);
        live.cancel();
      }
      lives.clear();
      chat.messages = settled(chat.messages);
      void chat.sendMessage();
    },
    start() {
      void ensureFont(direction.face);
      void chat.sendMessage({ text: brief });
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
