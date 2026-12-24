import { isToolUIPart, lastAssistantMessageIsCompleteWithToolCalls, type UIMessage } from "ai";
import { useEffect, useRef, useState } from "react";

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
  chat: {
    messages: UIMessage[];
    status: string;
    // the server going on by itself after a tool result, or picking a dropped turn up again
    isStreaming: boolean;
    isToolContinuation: boolean;
    isRecovering: boolean;
    error?: unknown;
    stop: () => unknown;
  },
  waitsForUser: (p: UIMessage["parts"][number]) => boolean,
) {
  const { messages, status, error, stop } = chat;
  const streaming =
    status === "submitted" || chat.isStreaming || chat.isToolContinuation || chat.isRecovering;
  // set at once on sending, before the chat reports it, so nothing else goes out in between
  const [sent, setSent] = useState(false);
  const since = useRef(0);
  // only a turn begun here goes on by itself; one found in the history on load does not
  const live = useRef(false);
  if (streaming && !live.current) live.current = true;
  if (error) live.current = false;
  const halted = useRef(false);
  useEffect(() => {
    if (streaming || error) setSent(false);
  }, [streaming, error]);
  // stopped while a tool ran in the browser: its result still arrives, so stop what follows
  useEffect(() => {
    if (halted.current && streaming) void stop();
  }, [streaming, stop]);
  return {
    busy: sent || streaming || (live.current && !halted.current && midTurn(messages, waitsForUser)),
    since: since.current,
    begin() {
      halted.current = false;
      since.current = Date.now();
      setSent(true);
    },
    halt() {
      halted.current = true;
      setSent(false);
      void stop();
    },
  };
}
