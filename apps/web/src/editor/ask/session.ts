import { DECLINED, liveBatch, needsApproval } from "@arture/ai-client";
import { useAgentChat } from "@cloudflare/ai-chat/react";
import { useAgent } from "agents/react";
import { getToolName, isToolUIPart, type UIMessage } from "ai";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { Ctx } from "../commands";
import { photoJobs } from "../edit-image";
import { saysEnough } from "./brief";
import { made, touched } from "./focus";
import { WRITES } from "./run";
import { agentTicket } from "./ticket";
import { inOrder, perform, runTool, host as tools } from "./tools";
import { useTurn } from "./turn";

const NOT_NEEDED = {
  ok: false,
  error:
    "The request says enough for a first version. Choose what is open yourself, get photos with find_photos, leave out facts you do not have, and make it.",
};
type Live = ReturnType<typeof liveBatch>;
export type Session = ReturnType<typeof useSession>;

// the conversation with the agent: its tools run here, on the open design
export function useSession(host: string, ctx: Ctx, docId: string) {
  const [down, setDown] = useState(false);
  const [up, setUp] = useState(false);
  const c = useRef(ctx);
  c.current = ctx;
  const { engine } = ctx;
  // the page a request was made on stays its page, wherever the user or the work goes next
  const home = useRef("");
  const page = useCallback(
    () => (engine.store.has(home.current) ? home.current : c.current.pageId),
    [engine],
  );
  const [line] = useState(inOrder);
  const lives = useRef(new Map<string, Live>());
  const mine = useRef<ReadonlySet<string>>(new Set());
  const clear = useRef(false);
  const request = useRef("");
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
    onToolCall: ({ toolCall, addToolOutput }) => {
      const { toolCallId, toolName, input } = toolCall;
      const live = lives.current.get(toolCallId);
      lives.current.delete(toolCallId);
      // questions wait for the user's answers, deletes and bulk edits for a yes
      if (toolName === "ask_user") {
        if (clear.current) addToolOutput({ toolCallId, output: NOT_NEEDED });
        return;
      }
      if (needsApproval(toolName, input, mine.current)) return live?.cancel();
      const work = { live, mine: mine.current, request: request.current };
      void line(() => perform(engine, page(), { name: toolName, input }, work)).then((output) =>
        addToolOutput({ toolCallId, output }),
      );
    },
  });
  const { messages, sendMessage, regenerate, error, addToolOutput } = chat;
  const asks = (p: UIMessage["parts"][number]) =>
    isToolUIPart(p) &&
    p.state === "input-available" &&
    (getToolName(p) === "ask_user"
      ? !clear.current
      : !!needsApproval(getToolName(p), p.input, mine.current));
  const turn = useTurn(chat, asks);
  mine.current = useMemo(() => made(messages), [messages]);
  const last = messages.at(-1)?.role === "assistant" ? messages.at(-1) : undefined;
  const ask = last?.parts.filter(isToolUIPart).find(asks);

  // edits land on the canvas while the model is still writing them
  useEffect(() => {
    for (const p of last?.parts ?? []) {
      if (!isToolUIPart(p) || getToolName(p) !== "apply_ops" || p.state !== "input-streaming")
        continue;
      let live = lives.current.get(p.toolCallId);
      if (!live) {
        live = liveBatch(engine, page(), tools(mine.current));
        lives.current.set(p.toolCallId, live);
      }
      live.push(p.input);
    }
  }, [last, engine, page]);

  // the design rides along so the agent can act without asking for it first
  const body = () => {
    home.current = c.current.pageId;
    return { body: { doc: runTool(engine, home.current, "read_doc", {}) } };
  };
  const answer = (output: unknown) => {
    if (ask) addToolOutput({ toolCallId: ask.toolCallId, output });
  };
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
        (p) => isToolUIPart(p) && WRITES.has(getToolName(p)) && p.state !== "output-available",
      ),
    // the layers being worked on right now
    layers: turn.busy
      ? [
          ...(last?.parts.flatMap(touched) ?? []),
          ...[...lives.current.values()].flatMap((l) => Object.values(l.ids)),
        ]
      : [],
    send(text: string) {
      turn.begin();
      request.current = text;
      clear.current = !engine.store.childIds(c.current.pageId).length && saysEnough(text);
      void sendMessage({ role: "user", parts: [{ type: "text", text }] }, body());
    },
    retry() {
      turn.begin();
      void regenerate(body());
    },
    stop() {
      photoJobs.stop("ai");
      turn.halt();
    },
    answer: (answers: { q: string; a: string | string[] }[]) => answer({ ok: true, answers }),
    approve: () => ask && answer(runTool(engine, page(), "apply_ops", ask.input)),
    decline: () => answer(DECLINED),
  };
}
