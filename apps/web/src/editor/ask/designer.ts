import { Chat } from "@ai-sdk/react";
import { APPROACHES, type Approach, runTool as run } from "@arture/ai-client";
import { Engine } from "@arture/engine";
import {
  DefaultChatTransport,
  getToolName,
  isToolUIPart,
  lastAssistantMessageIsCompleteWithToolCalls,
  type UIMessage,
} from "ai";
import { doing } from "./run";
import { agentTicket } from "./ticket";
import { host, runSlow } from "./tools";

export type Designer = {
  approach: Approach;
  label: string;
  engine: Engine;
  page: string;
  chat: Chat<UIMessage>;
  start: () => void;
  stop: () => void;
};

// one agent with its own page: the same tools as the dock, on a design nobody has yet
export function designer(
  at: { host: string; docId: string },
  approach: Approach,
  brief: string,
  size: { w: number; h: number },
): Designer {
  const engine = new Engine();
  const page = engine.addPage(size.w, size.h, "#ffffff");
  const doc = run(engine, page, "read_doc", {});
  const scheme = at.host.startsWith("localhost") ? "http" : "https";
  const api = `${scheme}://${at.host}/agents/arture-agent/${encodeURIComponent(at.docId)}/draft`;
  const chat: Chat<UIMessage> = new Chat<UIMessage>({
    transport: new DefaultChatTransport({
      prepareSendMessagesRequest: async ({ messages }) => {
        const { ticket = "" } = await agentTicket();
        return {
          api: `${api}?ticket=${encodeURIComponent(ticket)}`,
          body: { approach, doc, messages },
        };
      },
    }),
    sendAutomaticallyWhen: lastAssistantMessageIsCompleteWithToolCalls,
    onToolCall: ({ toolCall: { toolName: tool, toolCallId, input } }) => {
      const work = async () =>
        (await runSlow(engine, page, tool, input)) ?? run(engine, page, tool, input, host());
      // not awaited: the chat waits for this callback before it takes the result
      void work()
        .catch((e) => ({ ok: false, error: String(e) }))
        .then((output) => chat.addToolOutput({ tool, toolCallId, output }));
    },
  });
  return {
    approach,
    label: APPROACHES[approach].label,
    engine,
    page,
    chat,
    start: () => void chat.sendMessage({ text: brief }),
    stop: () => void chat.stop(),
  };
}

// what a designer is doing now, or null once it has finished
export function status(messages: UIMessage[], state: string) {
  const last = messages.at(-1);
  if (!last || last.role === "user") return "Thinking";
  const tool = last.parts.findLast(isToolUIPart);
  const waiting = lastAssistantMessageIsCompleteWithToolCalls({ messages });
  if (state === "ready" && !waiting && tool?.state === "output-available") return null;
  return tool ? doing(getToolName(tool), tool.input) : "Thinking";
}
