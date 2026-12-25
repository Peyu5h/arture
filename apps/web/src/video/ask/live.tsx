"use client";

import { check, outline } from "@arture/ai-client/video";
import { getToolName, isToolUIPart, type UIMessage } from "ai";
import { memo, useRef, useState } from "react";
import { touched } from "@/editor/ask/focus";
import { useHandUp } from "@/editor/ask/hand-up";
import { inOrder } from "@/editor/ask/in-order";
import type { LineProps } from "@/editor/ask/link";
import type { Answer } from "@/editor/ask/questions";
import type { Session as Talk } from "@/editor/ask/session";
import { useTalk } from "@/editor/ask/talk";
import type { Session } from "../session";
import { hostOf, listen } from "./host";
import { perform } from "./perform";
import { VIDEO } from "./words";

const asks = (p: UIMessage["parts"][number]) =>
  isToolUIPart(p) && p.state === "input-available" && getToolName(p) === "ask_user";
const nothing = () => {};

// the conversation with the agent: its tools run here, on the open video
function useVideoTalk(host: string, session: Session): Talk {
  const [line] = useState(inOrder);
  const known = useRef<ReadonlySet<string>>(new Set());
  const { up, down, chat, messages, last, turn } = useTalk(
    host,
    session.id,
    ({ toolName, input }, done) => {
      if (toolName === "ask_user") return;
      void line(() => perform(session, toolName, input, known.current)).then(done);
    },
    asks,
    // the timeline rides along, with the pauses in it, so most requests need no other look at it
    async () => {
      await listen(session, 4000);
      const here = hostOf(session);
      known.current = new Set(check(session.tl, here).map((i) => i.key));
      return { kind: "video", doc: outline(session.tl, here) };
    },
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
          isToolUIPart(p) && VIDEO.writes.has(getToolName(p)) && p.state !== "output-available",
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

export const Live = memo(function Live({ session, ...line }: LineProps & { session: Session }) {
  useHandUp(useVideoTalk(line.host, session), line);
  return null;
});
