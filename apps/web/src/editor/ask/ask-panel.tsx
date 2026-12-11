"use client";

import type { Engine } from "@arture/engine";
import { PAIRINGS, PALETTES } from "@arture/templates";
import { Button, cn } from "@arture/ui";
import { useAgentChat } from "@cloudflare/ai-chat/react";
import { useAgent } from "agents/react";
import { getToolName, isToolUIPart, type UIMessage } from "ai";
import {
  ArrowUp,
  Check,
  FileSearch,
  Palette,
  Search,
  Square,
  TriangleAlert,
  X,
} from "lucide-react";
import { Component, type ReactNode, Suspense, useEffect, useRef, useState } from "react";
import { z } from "zod";
import { runTool } from "./tools";

const icon = { size: 14, strokeWidth: 1.5, absoluteStrokeWidth: true };
const Config = z.object({ agentHost: z.string().nullable() });
const IDEAS = [
  "Make a poster for a Diwali sale at my sweet shop",
  "Add a Tamil heading for our tiffin menu",
  "Add the price ₹199 under the title",
];

export function AskPanel(props: {
  engine: Engine;
  pageId: string;
  docId: string;
  onClose: () => void;
}) {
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

function Chat({
  host,
  engine,
  pageId,
  docId,
}: {
  host: string;
  engine: Engine;
  pageId: string;
  docId: string;
}) {
  const [down, setDown] = useState(false);
  const [draft, setDraft] = useState("");
  const [undone, setUndone] = useState<ReadonlySet<string>>(new Set());
  const page = useRef(pageId);
  page.current = pageId;
  const end = useRef<HTMLDivElement>(null);
  const agent = useAgent({
    agent: "ArtureAgent",
    name: docId,
    host,
    onOpen: () => setDown(false),
    onClose: () => setDown(true),
  });
  const { messages, sendMessage, status, stop, error } = useAgentChat({
    agent,
    onToolCall: ({ toolCall, addToolOutput }) => {
      addToolOutput({
        toolCallId: toolCall.toolCallId,
        output: runTool(engine, page.current, toolCall.toolName, toolCall.input),
      });
    },
  });
  const busy = status === "submitted" || status === "streaming";

  useEffect(() => {
    if (messages.length) end.current?.scrollIntoView({ block: "end" });
  }, [messages]);

  const send = (text: string) => {
    const t = text.trim();
    if (!t || busy || down) return;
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
        {messages.length === 0 && !down && (
          <div className="pt-6">
            <p className="text-fg-muted text-xs">
              Describe a change and Arture edits this design. Every change is one undo step.
            </p>
            <div className="mt-3 flex flex-col items-start gap-1.5">
              {IDEAS.map((i) => (
                <button
                  key={i}
                  type="button"
                  onClick={() => send(i)}
                  className="rounded-sm border border-border px-2 py-1 text-left text-fg-muted text-xs hover:border-border-strong hover:text-fg focus-visible:outline-2 focus-visible:outline-ring"
                >
                  {i}
                </button>
              ))}
            </div>
          </div>
        )}
        {messages.map((m) => (
          <Message
            key={m.id}
            m={m}
            undone={undone}
            onUndo={(id) => {
              engine.history.undo();
              setUndone((u) => new Set(u).add(id));
            }}
          />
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
              disabled={!draft.trim() || down}
            >
              <ArrowUp {...icon} />
            </Button>
          )}
        </div>
      </form>
    </>
  );
}

const Applied = z.object({
  ok: z.boolean(),
  applied: z.number().optional(),
  errors: z.array(z.object({ message: z.string() })).optional(),
});

function Message({
  m,
  undone,
  onUndo,
}: {
  m: UIMessage;
  undone: ReadonlySet<string>;
  onUndo: (toolCallId: string) => void;
}) {
  if (m.role === "user")
    return (
      <div className="ml-6 rounded-md bg-surface-active px-3 py-2">
        {m.parts.map((p, i) =>
          // biome-ignore lint/suspicious/noArrayIndexKey: message parts only ever append
          p.type === "text" ? <p key={i}>{p.text}</p> : null,
        )}
      </div>
    );
  return (
    <div className="space-y-2">
      {m.parts.map((p, i) => {
        if (p.type === "text")
          return (
            // biome-ignore lint/suspicious/noArrayIndexKey: message parts only ever append
            <p key={i} className="leading-relaxed">
              {p.text}
            </p>
          );
        if (!isToolUIPart(p)) return null;
        const name = getToolName(p);
        const done = p.state === "output-available";
        if (name === "read_doc")
          return (
            <Step key={p.toolCallId} done={done} icon={<FileSearch {...icon} />}>
              {done ? "Read the page" : "Reading the page"}
            </Step>
          );
        if (name === "design_kit" || name === "find_elements")
          return (
            <Step
              key={p.toolCallId}
              done={done}
              icon={name === "design_kit" ? <Palette {...icon} /> : <Search {...icon} />}
            >
              {name === "design_kit"
                ? done
                  ? "Picked colours and type"
                  : "Picking colours and type"
                : done
                  ? "Searched elements"
                  : "Searching elements"}
            </Step>
          );
        const label = z
          .union([
            z.object({ label: z.string() }),
            z.object({ name: z.string() }).transform((x) => ({ label: `Add ${x.name}` })),
            z.object({ colors: z.array(z.string()) }).transform(() => ({ label: "Brand colours" })),
            z.object({ id: z.string() }).transform((x) => ({
              label:
                (name === "apply_fonts" ? PAIRINGS : PALETTES).find((s) => s.id === x.id)?.name ??
                x.id,
            })),
          ])
          .safeParse(p.input);
        const out = done ? Applied.safeParse(p.output) : null;
        const failed = p.state === "output-error" || (out?.success && !out.data.ok);
        return (
          <Step
            key={p.toolCallId}
            done={done && !failed}
            icon={failed ? <TriangleAlert {...icon} /> : <Check {...icon} />}
          >
            <span className="min-w-0 flex-1 truncate">
              {failed ? "Could not apply" : done ? "Applied" : "Applying"}{" "}
              {label.success ? `“${label.data.label}”` : "changes"}
            </span>
            {done && !failed && undone.has(p.toolCallId) && (
              <span className="px-1 text-fg-subtle text-xs">Undone</span>
            )}
            {done && !failed && !undone.has(p.toolCallId) && (
              <button
                type="button"
                onClick={() => onUndo(p.toolCallId)}
                className="rounded-sm px-1 text-fg-muted text-xs hover:bg-surface-hover hover:text-fg focus-visible:outline-2 focus-visible:outline-ring"
              >
                Undo
              </button>
            )}
          </Step>
        );
      })}
    </div>
  );
}

function Step({
  done,
  icon: i,
  children,
}: {
  done: boolean;
  icon: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <div
      className={cn(
        "flex items-center gap-2 rounded-sm border border-border px-2 py-1.5 text-xs",
        !done && "animate-pulse text-fg-muted",
      )}
    >
      <span className="shrink-0 text-fg-muted">{i}</span>
      {children}
    </div>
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
