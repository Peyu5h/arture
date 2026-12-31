import { getToolName, isToolUIPart, type UIMessage } from "ai";
import { useState } from "react";
import { touched } from "@/editor/ask/focus";
import { inOrder } from "@/editor/ask/in-order";
import type { Answer } from "@/editor/ask/questions";
import type { Words } from "@/editor/ask/run";
import type { Session as Talk } from "@/editor/ask/session";
import { useTalk } from "@/editor/ask/talk";

const asks = (p: UIMessage["parts"][number]) =>
  isToolUIPart(p) && p.state === "input-available" && getToolName(p) === "ask_user";
const nothing = () => {};

type Work = {
  words: Words;
  // runs a tool of the agent on the open document
  perform: (tool: string, input: unknown) => Promise<unknown> | unknown;
  // rides along with every request, so most need no other look at the document
  body: () => Promise<Record<string, unknown>>;
};

// a conversation about something other than a design: its tools run here, one after another
export function useWorkTalk(host: string, docId: string, { words, perform, body }: Work): Talk {
  const [line] = useState(inOrder);
  const { up, down, chat, messages, last, turn } = useTalk(
    host,
    docId,
    ({ toolName, input }, done) => {
      if (toolName === "ask_user") return;
      void line(async () => perform(toolName, input)).then(done);
    },
    asks,
    body,
  );
  const { sendMessage, regenerate, error, addToolOutput } = chat;
  const ask = last?.parts.filter(isToolUIPart).find(asks);
  return {
    up,
    down,
    error,
    messages,
    last,
    ask,
    busy: turn.busy,
    since: turn.since,
    writing:
      turn.busy &&
      !!last?.parts.some(
        (p) =>
          isToolUIPart(p) && words.writes.has(getToolName(p)) && p.state !== "output-available",
      ),
    layers: turn.busy ? (last?.parts.flatMap(touched) ?? []) : [],
    send(text: string) {
      turn.begin();
      void sendMessage({ role: "user", parts: [{ type: "text", text }] });
    },
    retry() {
      turn.begin();
      void regenerate();
    },
    stop: () => turn.halt(),
    answer: (answers: Answer[]) =>
      ask && addToolOutput({ toolCallId: ask.toolCallId, output: { ok: true, answers } }),
    // an edit is one undo away, so nothing here waits for a yes
    approve: nothing,
    decline: nothing,
  };
}
