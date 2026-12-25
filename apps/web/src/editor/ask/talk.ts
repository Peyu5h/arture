import { useAgentChat } from "@cloudflare/ai-chat/react";
import { useAgent } from "agents/react";
import type { UIMessage } from "ai";
import { useState } from "react";
import { agentTicket } from "./ticket";
import { useTurn } from "./turn";

type Call = { toolCallId: string; toolName: string; input: unknown };

// a conversation with the agent, whatever it works on
export function useTalk(
  host: string,
  docId: string,
  // runs a tool here, where the document is
  onCall: (call: Call, done: (output: unknown) => void) => void,
  asks: (p: UIMessage["parts"][number]) => boolean,
  // rides along with every request
  body?: () => Promise<Record<string, unknown>>,
) {
  const [down, setDown] = useState(false);
  const [up, setUp] = useState(false);
  const agent = useAgent({
    agent: "ArtureAgent",
    name: docId,
    host,
    query: agentTicket,
    // tickets live ten minutes; fetch a new one well before
    cacheTtl: 5 * 60_000,
    onOpen: () => {
      setUp(true);
      setDown(false);
    },
    onClose: () => {
      setUp(false);
      setDown(true);
    },
  });
  const chat = useAgentChat({
    agent,
    ...(body && { body }),
    onToolCall: ({ toolCall, addToolOutput }) =>
      onCall(toolCall, (output) => addToolOutput({ toolCallId: toolCall.toolCallId, output })),
  });
  const turn = useTurn(chat, asks);
  const { messages } = chat;
  const last = messages.at(-1)?.role === "assistant" ? messages.at(-1) : undefined;
  return { up, down, chat, messages, last, turn };
}
