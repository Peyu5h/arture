import { DECLINED, liveBatch, needsApproval } from "@arture/ai-client";
import type { PieceBrief } from "@arture/ai-client/piece";
import { getToolName, isToolUIPart, type UIMessage } from "ai";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { Ctx } from "../commands";
import { photoJobs } from "../edit-image";
import { brandFor } from "./brand";
import { saysEnough } from "./brief";
import { made, touched } from "./focus";
import { inOrder } from "./in-order";
import type { Work } from "./look";
import { knownBy, said } from "./piece/said";
import type { Start } from "./piece/start";
import { WRITES } from "./run";
import { useTalk } from "./talk";
import { perform, runTool, host as tools } from "./tools";

const NOT_NEEDED = {
  ok: false,
  error:
    "The request says enough for a first version. Choose what is open yourself, get photos with find_photos, leave out facts you do not have, and make it.",
};
type Live = ReturnType<typeof liveBatch>;
export type Session = ReturnType<typeof useSession>;

// the conversation with the agent: its tools run here, on the open design
export function useSession(host: string, ctx: Ctx, docId: string) {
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
  const asked = useRef<PieceBrief>(undefined);
  const about = useRef<Pick<Work, "known" | "fresh" | "samples">>({});
  // layers of the library design it began from are the agent's to change too
  const laid = useRef<string[]>([]);
  const asks = (p: UIMessage["parts"][number]) =>
    isToolUIPart(p) &&
    p.state === "input-available" &&
    (getToolName(p) === "ask_user"
      ? !clear.current
      : !!needsApproval(getToolName(p), p.input, mine.current));
  const { up, down, chat, messages, last, turn } = useTalk(
    host,
    docId,
    ({ toolCallId, toolName, input }, done) => {
      const live = lives.current.get(toolCallId);
      lives.current.delete(toolCallId);
      // questions wait for the user's answers, deletes and bulk edits for a yes
      if (toolName === "ask_user") {
        if (clear.current) done(NOT_NEEDED);
        return;
      }
      if (needsApproval(toolName, input, mine.current)) return live?.cancel();
      const work = { live, mine: mine.current, request: request.current, ...about.current };
      void line(() => perform(engine, page(), { name: toolName, input }, work)).then(done);
    },
    asks,
  );
  const { sendMessage, regenerate, error, addToolOutput } = chat;
  mine.current = useMemo(() => new Set([...made(messages), ...laid.current]), [messages]);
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
  const body = (piece?: PieceBrief) => {
    home.current = c.current.pageId;
    return {
      body: { doc: runTool(engine, home.current, "read_doc", {}), ...(piece && { piece }) },
    };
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
    send(text: string, piece?: PieceBrief, start?: Start) {
      turn.begin();
      request.current = text;
      asked.current = piece;
      const fresh = !engine.store.childIds(c.current.pageId).length;
      const samples = start?.samples;
      laid.current = start?.ids ?? [];
      about.current = {
        fresh,
        samples,
        known: knownBy(
          engine,
          [...messages.filter((m) => m.role === "user"), { parts: said(text, piece) }],
          samples,
        ),
      };
      clear.current = !!start || (fresh && (!!piece || saysEnough(text)));
      const brand = brandFor(text, piece?.kind, fresh && !start);
      void sendMessage({ role: "user", parts: said(text, piece, start, brand) }, body(piece));
    },
    retry() {
      turn.begin();
      void regenerate(body(asked.current));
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
