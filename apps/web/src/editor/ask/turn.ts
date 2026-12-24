import { isToolUIPart, lastAssistantMessageIsCompleteWithToolCalls, type UIMessage } from "ai";
import { useEffect, useRef } from "react";

// between two model steps the stream is closed while the browser runs a tool or the agent is
// about to go on; that is still the same turn, not the end of it
export function midTurn(
  messages: UIMessage[],
  waitsForUser: (p: UIMessage["parts"][number]) => boolean,
) {
  const last = messages.at(-1);
  if (last?.role !== "assistant" || last.parts.some(waitsForUser)) return false;
  return (
    last.parts.some((p) => isToolUIPart(p) && p.state === "input-available") ||
    lastAssistantMessageIsCompleteWithToolCalls({ messages })
  );
}

// whether the agent is working, from the request until its last word
export function useTurn(
  chat: { messages: UIMessage[]; status: string; error?: unknown; stop: () => unknown },
  waitsForUser: (p: UIMessage["parts"][number]) => boolean,
) {
  const { messages, status, error, stop } = chat;
  // only a turn begun here goes on by itself; one found in the history on load does not
  const live = useRef(false);
  const streaming = status === "submitted" || status === "streaming";
  if (streaming && !live.current) live.current = true;
  if (error) live.current = false;
  const halted = useRef(false);
  // stopped while a tool ran in the browser: its result still arrives, so stop what follows
  useEffect(() => {
    if (halted.current && streaming) void stop();
  }, [streaming, stop]);
  return {
    busy: streaming || (live.current && !halted.current && midTurn(messages, waitsForUser)),
    begin() {
      halted.current = false;
    },
    halt() {
      halted.current = true;
      void stop();
    },
  };
}
