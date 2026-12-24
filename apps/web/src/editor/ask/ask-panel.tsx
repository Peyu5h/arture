"use client";

import { DECLINED, liveBatch, needsApproval, runTool as run } from "@arture/ai-client";
import { Conversation, Mascot, type Mood, Pending, Shimmer } from "@arture/ui/agent";
import { useAgentChat } from "@cloudflare/ai-chat/react";
import { useAgent } from "agents/react";
import { getToolName, isToolUIPart, type UIMessage } from "ai";
import { TriangleAlert } from "lucide-react";
import { Fragment, Suspense, useEffect, useMemo, useRef, useState } from "react";
import { z } from "zod";
import type { Ctx } from "../commands";
import { AskEmpty } from "./ask-empty";
import { wantsOptions } from "./brief";
import { Composer } from "./composer";
import { DockHeader, Guard, Loading, Notice } from "./dock-chrome";
import { DraftPicker } from "./drafts";
import { explain } from "./explain";
import { agentFocus, made, touched } from "./focus";
import { instant } from "./intents";
import { type Approval, Instant, Message } from "./message";
import { describeBatch, drawBatch } from "./preview";
import { agentTicket } from "./ticket";
import { keepPhotos, runSlow, runTool, host as tools } from "./tools";
import { useTurn } from "./turn";
import { Variants } from "./variants";
import { WRITES } from "./work-log";

const Config = z.object({ agentHost: z.string().nullable() });
type Props = { ctx: Ctx; docId: string; onClose: () => void };

export function AskPanel(props: Props) {
  const [host, setHost] = useState<string | null>();
  useEffect(() => {
    fetch("/api/config")
      .then((r) => r.json())
      .then((j) => setHost(Config.parse(j).agentHost))
      .catch(() => setHost(null));
  }, []);
  const idle = (
    <DockHeader
      mood={host === null ? "sad" : "idle"}
      status="Not connected"
      onClose={props.onClose}
    />
  );
  return (
    <section
      aria-label="Ask Arture"
      className="flex h-full min-h-0 flex-col"
      onKeyDown={(e) => {
        if (e.key === "Escape") props.onClose();
      }}
    >
      {host === undefined ? (
        <>
          <DockHeader mood="idle" status="Connecting" onClose={props.onClose} />
          <Loading />
        </>
      ) : host === null ? (
        <>
          {idle}
          <Notice title="Ask Arture is not connected on this server">
            The agent runs as its own service. Locally, start it with{" "}
            <code className="font-mono text-fg">pnpm --filter @arture/agent dev</code> and set{" "}
            <code className="font-mono text-fg">AGENT_HOST</code>; previews need the agent deployed.
          </Notice>
        </>
      ) : (
        <Guard host={host} header={idle}>
          <Suspense fallback={<Loading />}>
            <Chat host={host} {...props} />
          </Suspense>
        </Guard>
      )}
    </section>
  );
}

type Local = { id: string; text: string; reply: string; ok: boolean; undo: boolean; at: number };
type Live = ReturnType<typeof liveBatch>;

function Chat({ host, ctx, docId, onClose }: { host: string } & Props) {
  const [down, setDown] = useState(false);
  const [undone, setUndone] = useState<ReadonlySet<string>>(new Set());
  const [local, setLocal] = useState<Local[]>([]);
  const [hover, setHover] = useState<string[] | null>(null);
  const [cheer, setCheer] = useState(false);
  const [typing, setTyping] = useState(false);
  const c = useRef(ctx);
  c.current = ctx;
  const { engine } = ctx;
  const lives = useRef(new Map<string, Live>());
  const mine = useRef<ReadonlySet<string>>(new Set());
  const agent = useAgent({
    agent: "ArtureAgent",
    name: docId,
    host,
    query: agentTicket,
    // tickets live ten minutes; fetch a new one well before
    cacheTtl: 5 * 60_000,
    onOpen: () => setDown(false),
    onClose: () => setDown(true),
  });
  const chat = useAgentChat({
    agent,
    onToolCall: ({ toolCall, addToolOutput }) => {
      const { toolCallId, toolName, input } = toolCall;
      const live = lives.current.get(toolCallId);
      lives.current.delete(toolCallId);
      // questions wait for the user's answers, deletes and bulk edits for approval, both in a card
      if (toolName === "ask_user") return;
      if (needsApproval(toolName, input, mine.current)) return live?.cancel();
      const page = c.current.pageId;
      const slow = runSlow(engine, page, toolName, input);
      if (slow) {
        const failed = (e: unknown) => ({ ok: false, error: String(e) });
        void slow.catch(failed).then((output) => addToolOutput({ toolCallId, output }));
        return;
      }
      const kit = tools(mine.current);
      const output =
        toolName === "apply_ops"
          ? (live ?? liveBatch(engine, page, kit)).finish(input)
          : run(engine, page, toolName, input, kit);
      addToolOutput({ toolCallId, output });
    },
  });
  const { messages, sendMessage, regenerate, error, addToolOutput } = chat;
  const asks = (p: UIMessage["parts"][number]) =>
    isToolUIPart(p) &&
    p.state === "input-available" &&
    (getToolName(p) === "ask_user" || !!needsApproval(getToolName(p), p.input, mine.current));
  const turn = useTurn(chat, asks);
  const { busy } = turn;
  mine.current = useMemo(() => made(messages), [messages]);
  // restore points: the newest undo step when each message was sent, keyed by message id
  const marks = useRef(new Map<string, unknown>());
  const pending = useRef<unknown>(undefined);
  const [, bump] = useState(0);
  const [styles, setStyles] = useState(false);
  const [draft, setDraft] = useState<string | null>(null);
  useEffect(() => {
    if (pending.current === undefined) return;
    const u = messages.findLast((m) => m.role === "user");
    if (!u || marks.current.has(u.id)) return;
    marks.current.set(u.id, pending.current);
    pending.current = undefined;
  }, [messages]);
  const restorer = (id: string) => {
    const mark = marks.current.get(id);
    if (mark === undefined || busy || !engine.history.canRestore(mark)) return undefined;
    return () => {
      engine.history.restore(mark);
      bump((n) => n + 1);
    };
  };
  const failed = error ? explain(error) : null;
  const last = messages.at(-1)?.role === "assistant" ? messages.at(-1) : undefined;

  // edits land on the canvas while the model is still writing them
  useEffect(() => {
    for (const p of last?.parts ?? []) {
      if (!isToolUIPart(p) || getToolName(p) !== "apply_ops" || p.state !== "input-streaming")
        continue;
      let live = lives.current.get(p.toolCallId);
      if (!live) {
        live = liveBatch(engine, c.current.pageId, tools(mine.current));
        lives.current.set(p.toolCallId, live);
      }
      live.push(p.input);
    }
  }, [last, engine]);

  const streaming = [...lives.current.values()].flatMap((l) => Object.values(l.ids));
  const working = busy ? [...(last?.parts.flatMap(touched) ?? []), ...streaming] : [];
  const focus = (hover ?? working).join();
  useEffect(() => {
    agentFocus.set(focus ? focus.split(",") : [], busy && !hover);
  }, [focus, busy, hover]);
  useEffect(() => () => agentFocus.set([], false), []);

  const waiting = last?.parts.some(asks);
  const writing =
    busy &&
    last?.parts.some(
      (p) => isToolUIPart(p) && WRITES.has(getToolName(p)) && p.state !== "output-available",
    );
  const was = useRef(busy);
  useEffect(() => {
    const finished = was.current && !busy && !error;
    was.current = busy;
    if (!finished) return;
    void keepPhotos(engine);
    setCheer(true);
    const t = setTimeout(() => setCheer(false), 1600);
    return () => clearTimeout(t);
  }, [busy, error, engine]);
  const [mood, label]: [Mood, string] =
    down || error
      ? ["sad", down ? "Offline, reconnecting" : "Something went wrong"]
      : waiting
        ? ["asking", "Waiting for you"]
        : writing
          ? ["working", "Editing the canvas"]
          : busy
            ? ["thinking", "Thinking"]
            : cheer
              ? ["happy", "Done"]
              : typing
                ? ["typing", "Listening"]
                : ["idle", "Ready"];

  const approval: Approval = {
    needs: (name, input) => !!needsApproval(name, input, mine.current),
    describe: (input) => describeBatch(engine, input),
    draw: (canvas, input, after) => drawBatch(engine, c.current.pageId, canvas, input, after),
    approve: (toolCallId, input) =>
      addToolOutput({ toolCallId, output: runTool(engine, c.current.pageId, "apply_ops", input) }),
    deny: (toolCallId) => addToolOutput({ toolCallId, output: DECLINED }),
  };
  const undo = (id: string) => {
    engine.history.undo();
    setUndone((u) => new Set(u).add(id));
  };

  // returns whether the text was taken, so the composer can clear
  const send = (text: string) => {
    const t = text.trim();
    if (!t) return false;
    const cmd = instant(t);
    // typed commands need no agent; they only wait while an edit is being written
    if (cmd) {
      if (writing) return false;
      const ok = cmd.when?.(c.current) ?? true;
      const before = engine.store.version;
      if (ok) cmd.run(c.current);
      const undo = ok && cmd.group !== "View" && engine.store.version !== before;
      const reply = ok ? cmd.label.replace("…", "") : "Select a layer first.";
      const at = messages.length;
      setLocal((l) => [...l, { id: `local_${l.length}`, text: t, reply, ok, undo, at }]);
      return true;
    }
    if (busy || down) return false;
    // asking for options on an empty page drafts three of them instead of one
    if (wantsOptions(t) && engine.store.childIds(c.current.pageId).length === 0) {
      setDraft(t);
      return true;
    }
    // the design rides along so the agent can act without asking for it first
    const doc = runTool(engine, c.current.pageId, "read_doc", {});
    pending.current = engine.history.mark();
    turn.begin();
    void sendMessage({ role: "user", parts: [{ type: "text", text: t }] }, { body: { doc } });
    return true;
  };

  return (
    <>
      <DockHeader
        mood={mood}
        status={label}
        onClose={onClose}
        onStyles={busy ? undefined : () => setStyles((v) => !v)}
      />
      {draft && (
        <DraftPicker
          engine={engine}
          pageId={c.current.pageId}
          host={host}
          docId={docId}
          brief={draft}
          onClose={() => setDraft(null)}
        />
      )}
      {styles && (
        <Variants engine={engine} pageId={c.current.pageId} onClose={() => setStyles(false)} />
      )}
      <Conversation>
        {down && (
          <Notice title="Cannot reach the agent">
            Tried <code className="font-mono text-fg">{host}</code>. It may still be starting; this
            reconnects on its own.
          </Notice>
        )}
        {messages.length + local.length === 0 && !down && <AskEmpty onPick={send} />}
        {[undefined, ...messages].map((m, i) => (
          <Fragment key={m?.id ?? "start"}>
            {m && (
              <Message
                m={m}
                running={busy && m === last}
                undone={undone}
                onUndo={undo}
                onHover={setHover}
                onRestore={m.role === "user" ? restorer(m.id) : undefined}
                approval={approval}
                onAnswer={(toolCallId, answers) =>
                  addToolOutput({ toolCallId, output: { ok: true, answers } })
                }
              />
            )}
            {local
              .filter((l) => l.at === i)
              .map((l) => (
                <Instant key={l.id} {...l} undone={undone.has(l.id)} onUndo={() => undo(l.id)} />
              ))}
          </Fragment>
        ))}
        {busy && !last && (
          <Pending
            label={
              <span className="flex items-center gap-1.5">
                <Mascot mood="thinking" size={18} />
                <Shimmer>Thinking</Shimmer>
              </span>
            }
          />
        )}
        {failed && (
          <div
            role="alert"
            title={error?.message}
            className="flex items-start gap-1.5 text-danger text-xs"
          >
            <TriangleAlert size={14} strokeWidth={1.5} className="mt-px shrink-0" />
            <span className="flex-1">{failed.text}</span>
            {failed.retry && (
              <button
                type="button"
                onClick={() =>
                  void regenerate({
                    body: { doc: runTool(engine, c.current.pageId, "read_doc", {}) },
                  })
                }
                className="-my-0.5 rounded-sm px-1.5 py-0.5 font-medium text-fg underline-offset-2 hover:underline focus-visible:outline-2 focus-visible:outline-ring active:opacity-70"
              >
                Try again
              </button>
            )}
          </div>
        )}
      </Conversation>
      <Composer
        engine={engine}
        busy={busy}
        offline={down}
        onSend={send}
        onStop={turn.halt}
        onTyping={setTyping}
        canInstant={(t) => !!instant(t)}
      />
    </>
  );
}
