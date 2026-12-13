"use client";

import { DECLINED, needsApproval } from "@arture/ai-client";
import { Button } from "@arture/ui";
import { useAgentChat } from "@cloudflare/ai-chat/react";
import { useAgent } from "agents/react";
import { ArrowUp, Square, TriangleAlert, X } from "lucide-react";
import { Component, Fragment, type ReactNode, Suspense, useEffect, useRef, useState } from "react";
import { z } from "zod";
import type { Ctx } from "../commands";
import { AskEmpty } from "./ask-empty";
import { agentFocus, touched } from "./focus";
import { instant } from "./intents";
import { type Approval, Instant, Message } from "./message";
import { describeBatch, drawBatch } from "./preview";
import { runTool } from "./tools";

const icon = { size: 14, strokeWidth: 1.5, absoluteStrokeWidth: true };
const Config = z.object({ agentHost: z.string().nullable() });
export function AskPanel(props: { ctx: Ctx; docId: string; onClose: () => void }) {
  const [host, setHost] = useState<string | null>();
  useEffect(() => {
    fetch("/api/config")
      .then((r) => r.json())
      .then((j) => setHost(Config.parse(j).agentHost))
      .catch(() => setHost(null));
  }, []);
  return (
    <section
      aria-label="Ask Arture"
      className="flex h-full min-h-0 flex-col"
      onKeyDown={(e) => {
        if (e.key === "Escape") props.onClose();
      }}
    >
      <header className="flex h-10 shrink-0 items-center justify-between border-border border-b px-3">
        <h2 className="font-medium text-sm">Ask Arture</h2>
        <button
          type="button"
          aria-label="Close Ask Arture"
          onClick={props.onClose}
          className="grid size-6 place-items-center rounded-sm text-fg-muted hover:bg-surface-hover hover:text-fg focus-visible:outline-2 focus-visible:outline-ring"
        >
          <X {...icon} />
        </button>
      </header>
      {host === undefined ? (
        <Loading />
      ) : host === null ? (
        <Notice title="Ask Arture is not connected on this server">
          The agent runs as its own service. Locally, start it with{" "}
          <code className="font-mono text-fg">pnpm --filter @arture/agent dev</code> and set{" "}
          <code className="font-mono text-fg">AGENT_HOST</code>; previews need the agent deployed.
        </Notice>
      ) : (
        <Guard host={host}>
          <Suspense fallback={<Loading />}>
            <Chat host={host} {...props} />
          </Suspense>
        </Guard>
      )}
    </section>
  );
}

function Loading() {
  return (
    <div aria-hidden className="space-y-2 p-3">
      <div className="h-4 w-3/4 animate-pulse rounded-sm bg-surface-hover" />
      <div className="h-4 w-1/2 animate-pulse rounded-sm bg-surface-hover" />
    </div>
  );
}

// history fetch throws through suspense when the agent is down; keep the editor alive
class Guard extends Component<{ host: string; children: ReactNode }, { failed: boolean }> {
  override state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  override render() {
    if (!this.state.failed) return this.props.children;
    return (
      <Notice title="Cannot reach the agent">
        Tried <code className="font-mono text-fg">{this.props.host}</code>.{" "}
        <button
          type="button"
          onClick={() => this.setState({ failed: false })}
          className="underline underline-offset-2 hover:text-fg focus-visible:outline-2 focus-visible:outline-ring"
        >
          Try again
        </button>
      </Notice>
    );
  }
}

type Local = { id: string; text: string; reply: string; ok: boolean; undo: boolean; at: number };

function Chat({ host, ctx, docId }: { host: string; ctx: Ctx; docId: string }) {
  const [down, setDown] = useState(false);
  const [draft, setDraft] = useState("");
  const [undone, setUndone] = useState<ReadonlySet<string>>(new Set());
  const [local, setLocal] = useState<Local[]>([]);
  const c = useRef(ctx);
  c.current = ctx;
  const { engine } = ctx;
  const end = useRef<HTMLDivElement>(null);
  const agent = useAgent({
    agent: "ArtureAgent",
    name: docId,
    host,
    onOpen: () => setDown(false),
    onClose: () => setDown(true),
  });
  const { messages, sendMessage, status, stop, error, addToolOutput } = useAgentChat({
    agent,
    onToolCall: ({ toolCall, addToolOutput }) => {
      // questions wait for the user's pick, deletes and bulk edits for approval, both in a card
      if (toolCall.toolName === "ask_user") return;
      if (needsApproval(toolCall.toolName, toolCall.input)) return;
      addToolOutput({
        toolCallId: toolCall.toolCallId,
        output: runTool(engine, c.current.pageId, toolCall.toolName, toolCall.input),
      });
    },
  });
  const busy = status === "submitted" || status === "streaming";
  const [hover, setHover] = useState<string[] | null>(null);
  const last = messages.at(-1);
  const working = busy && last?.role === "assistant" ? last.parts.flatMap(touched) : [];
  const focus = (hover ?? working).join();
  useEffect(() => {
    agentFocus.set(focus ? focus.split(",") : [], busy && !hover);
  }, [focus, busy, hover]);
  useEffect(() => () => agentFocus.set([], false), []);
  const approval: Approval = {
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

  useEffect(() => {
    if (messages.length) end.current?.scrollIntoView({ block: "end" });
  }, [messages]);

  const send = (text: string) => {
    const t = text.trim();
    if (!t || busy) return;
    const cmd = instant(t);
    if (cmd) {
      const ok = cmd.when?.(c.current) ?? true;
      const before = engine.store.version;
      if (ok) cmd.run(c.current);
      const undo = ok && cmd.group !== "View" && engine.store.version !== before;
      const reply = ok ? cmd.label.replace("…", "") : "Select a layer first.";
      const at = messages.length;
      setLocal((l) => [...l, { id: `local_${l.length}`, text: t, reply, ok, undo, at }]);
      setDraft("");
      return;
    }
    if (down) return;
    void sendMessage({ role: "user", parts: [{ type: "text", text: t }] });
    setDraft("");
  };

  return (
    <>
      <div className="min-h-0 flex-1 space-y-4 overflow-y-auto p-3 text-sm" aria-live="polite">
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
                undone={undone}
                onUndo={undo}
                onHover={setHover}
                approval={approval}
                onAnswer={(toolCallId, answer) =>
                  addToolOutput({ toolCallId, output: { ok: true, answer } })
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
        {busy && messages.at(-1)?.role === "user" && (
          <p className="animate-pulse text-fg-subtle text-xs">Thinking</p>
        )}
        {error && (
          <p role="alert" className="flex items-start gap-1.5 text-danger text-xs">
            <TriangleAlert {...icon} className="mt-px shrink-0" />
            {error.message || "Something went wrong. Try again."}
          </p>
        )}
        <div ref={end} />
      </div>
      <form
        className="shrink-0 border-border border-t p-2"
        onSubmit={(e) => {
          e.preventDefault();
          send(draft);
        }}
      >
        <div className="flex items-end gap-1 rounded-md border border-border bg-bg p-1 focus-within:border-border-strong">
          <textarea
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
                e.preventDefault();
                send(draft);
              }
            }}
            rows={2}
            placeholder="Ask for a change"
            aria-label="Message Arture"
            className="max-h-40 min-h-9 flex-1 resize-none bg-transparent px-1.5 py-1 text-sm outline-none placeholder:text-fg-muted"
          />
          {busy ? (
            <Button
              type="button"
              size="icon"
              variant="secondary"
              aria-label="Stop"
              onClick={() => stop()}
            >
              <Square {...icon} />
            </Button>
          ) : (
            <Button
              type="submit"
              size="icon"
              variant="primary"
              aria-label="Send"
              disabled={!draft.trim() || (down && !instant(draft))}
            >
              <ArrowUp {...icon} />
            </Button>
          )}
        </div>
      </form>
    </>
  );
}

function Notice({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div role="status" className="m-3 space-y-1 rounded-sm border border-border p-3 text-xs">
      <p className="font-medium text-fg">{title}</p>
      <p className="text-fg-muted leading-relaxed">{children}</p>
    </div>
  );
}
