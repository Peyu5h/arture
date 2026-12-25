"use client";

import {
  CardAction,
  Conversation,
  FollowUps,
  type Mood,
  QueueTray,
  Thinking,
  UserBubble,
} from "@arture/ui/agent";
import { TriangleAlert } from "lucide-react";
import { Fragment, useEffect, useRef, useState } from "react";
import { localDocs } from "@/lib/local-docs";
import type { Ctx } from "../commands";
import { AskEmpty } from "./ask-empty";
import { nameFor, wantsOptions } from "./brief";
import { Composer } from "./composer";
import { useDeck, useSlideWork } from "./deck/use-deck";
import { DockHeader, Loading, Notice } from "./dock-chrome";
import { DraftPicker } from "./drafts";
import { explain } from "./explain";
import { agentFocus, made } from "./focus";
import { instant } from "./intents";
import { useLink } from "./link";
import { type Local, LocalEntry, type Note } from "./locals";
import { Message } from "./message";
import { describeBatch, drawBatch } from "./preview";
import { useQueue } from "./queue";
import { useRewind } from "./rewind";
import { readRun } from "./run";
import { useShowcase } from "./showcase/use-showcase";
import { keepPhotos } from "./tools";
import { Variants } from "./variants";
import { YourTurn } from "./your-turn";

export function Chat({
  ctx,
  docId,
  focus: asked,
  onClose,
}: {
  ctx: Ctx;
  docId: string;
  // goes up each time someone asks for the message box
  focus: number;
  onClose: () => void;
}) {
  const { engine, pageId, vp } = ctx;
  const link = useLink(ctx, docId);
  const { host, session: s } = link;
  const { messages, last, ask, down, error } = s;
  const rewind = useRewind(engine, messages);
  const { undone } = rewind;
  const [local, setLocal] = useState<Local[]>([]);
  const [hover, setHover] = useState<string[] | null>(null);
  const [cheer, setCheer] = useState(false);
  const [typing, setTyping] = useState(false);
  const [styles, setStyles] = useState(false);
  const [draft, setDraft] = useState<string | null>(null);
  const [sent, setSent] = useState(0);
  const [begin, setBegin] = useState<{ text: string }>();

  const show = useShowcase(engine, docId, {
    count: messages.length,
    undone,
    view: (id) => vp.setPage(id),
    put: (x) =>
      setLocal((all) =>
        all.some((l) => l.id === x.id && l.at === x.at)
          ? all.map((l) => (l.id === x.id && l.at === x.at ? x : l))
          : [...all, x],
      ),
  });
  const { work } = show;
  const deck = useDeck(ctx, docId, {
    ...link,
    put: (e, id = `deck_${Date.now()}`) => {
      setLocal((all) => {
        const at = all.find((l) => l.id === id)?.at ?? messages.length;
        const entry = { ...e, id, at };
        return all.some((l) => l.id === id)
          ? all.map((l) => (l.id === id ? entry : l))
          : [...all, entry];
      });
      return id;
    },
    drop: (id) => setLocal((all) => all.filter((l) => l.id !== id)),
  });
  const busy = s.busy || !!work || deck.busy;
  const layers = work?.layers ?? (deck.layers.length ? deck.layers : s.layers);

  const took = useRef(new Map<string, number>());
  const was = useRef(busy);
  const { since } = s;
  useEffect(() => {
    const finished = was.current && !busy && !error;
    was.current = busy;
    if (!finished || ask) return;
    if (last) took.current.set(last.id, Date.now() - since);
    void keepPhotos(engine);
    setCheer(true);
    const t = setTimeout(() => setCheer(false), 1600);
    return () => clearTimeout(t);
  }, [busy, error, engine, last, ask, since]);

  // new work is easier to judge without handles on it
  const request = messages
    .findLast((m) => m.role === "user")
    ?.parts.find((p) => p.type === "text")?.text;
  const added = busy ? [...made(messages)].join() : "";
  useEffect(() => {
    const ids = added.split(",").filter((id) => (engine.store.get(id)?.type ?? "page") !== "page");
    const all = engine.store.childIds(pageId).every((id) => ids.includes(id));
    if (ids.length) engine.select([]);
    if (request && all && ids.length > 3) localDocs.name(docId, nameFor(request));
  }, [added, request, engine, pageId, docId]);

  // the view goes with the work when it moves to another page
  const at = engine.store.absolute(layers.at(-1) ?? "").page?.id;
  useEffect(() => {
    if (at && at !== vp.getState().page) vp.setPage(at);
  }, [at, vp]);

  const [mood, label]: [Mood, string] =
    down || error
      ? ["sad", down ? "Offline, reconnecting" : "Something went wrong"]
      : ask || deck.waiting
        ? ["asking", "Waiting for you"]
        : s.writing || work || deck.layers.length
          ? ["working", "Editing the canvas"]
          : busy
            ? ["thinking", "Thinking"]
            : cheer
              ? ["happy", "Done"]
              : [typing ? "typing" : "idle", "Ready"];

  const focus = (hover ?? layers).join();
  useEffect(() => {
    agentFocus.set({ ids: focus ? focus.split(",") : [], working: busy && !hover, mood });
  }, [focus, busy, hover, mood]);
  useEffect(() => () => agentFocus.set({ ids: [], working: false, mood: "idle" }), []);

  const note = (l: Omit<Note, "id" | "at">) =>
    setLocal((all) => [...all, { ...l, id: `local_${all.length}`, at: messages.length }]);
  const blank = engine.store.childIds(pageId).length === 0;
  const start = (text: string) => {
    const cmd = instant(text);
    if (cmd) {
      const can = () => cmd.when?.(ctx) ?? true;
      // with nothing selected, "this" is what was just made
      if (!engine.selected.length && !can())
        engine.select([...made(messages)].filter((id) => engine.store.get(id)?.type !== "page"));
      const ok = can();
      const mark = engine.history.mark();
      if (ok) cmd.run(ctx);
      const reply = ok ? cmd.label.replace("…", "") : "Select a layer first";
      return note({ text, reply, ok, ...(ok && cmd.group !== "View" && { mark }) });
    }
    if (show.take(text, pageId, blank) || deck.take(text)) return;
    // asking for options on an empty page puts three designers on it instead of one
    if (blank && wantsOptions(text)) {
      link.wake();
      return setDraft(text);
    }
    rewind.mark();
    s.send(text);
  };
  const queue = useQueue({ idle: !busy && !ask && !down && !draft, failed: !!error }, start);
  // returns whether the text was taken, so the message box can clear
  const send = (text: string) => {
    const t = text.trim();
    if (!t) return false;
    // typed commands need no agent; they only wait while an edit is being written
    const wait = instant(t) ? s.writing || work : busy || queue.lined;
    if (!wait && down && !instant(t)) return false;
    if (wait) queue.add(t);
    else start(t);
    setSent((n) => n + 1);
    return true;
  };

  useSlideWork(ctx, send, (text) => {
    setBegin({ text });
    setSent((n) => n + 1);
  });

  // going back to a request takes everything after it along
  const after = (at: number, from: number) => [
    ...messages.slice(at).map((m) => m.id),
    ...local.slice(from).map((l) => l.id),
  ];
  const back = (mark: unknown, ids: string[], later: boolean, id: string) => {
    if (undone.has(id)) return <span className="px-2 text-fg-subtle text-xs">Undone</span>;
    const go = busy ? undefined : rewind.to(mark, ids);
    return (
      go && (
        <CardAction
          onClick={go}
          title={later ? "Undo this and everything after it" : "Undo this change"}
        >
          {later ? "Rewind" : "Undo"}
        </CardAction>
      )
    );
  };
  const locals = (at: number) =>
    local.map((l, k) => {
      if (l.at !== at) return null;
      const later = messages.length > at || local.length > k + 1;
      const next = local.slice(k + 1);
      return (
        <LocalEntry
          key={l.id}
          l={l}
          newest={!next.some((x) => "page" in x && "page" in l && x.page === l.page)}
          engine={engine}
          deck={deck}
          work={work}
          back={"mark" in l && back(l.mark, after(at, k), later, l.id)}
          onHover={setHover}
          onShow={(page) => vp.setPage(page)}
        />
      );
    });

  const story = last && !busy && !ask && !error ? readRun(last.parts, false) : null;
  const more =
    !busy &&
    !queue.items.length &&
    (show.begun || (story?.changed && !story.small && !undone.has(last!.id)));
  const photo = [...engine.store.all()].some((n) => n.type === "image");
  const failed = error ? explain(error) : null;
  const fresh =
    !messages.length &&
    !local.length &&
    !deck.left.length &&
    !(show.loading || link.waiting || link.loading || draft || styles || down || host === null);
  return (
    <>
      <DockHeader
        status={label}
        onClose={onClose}
        {...(!busy && !ask && !blank && { onStyles: () => setStyles((v) => !v) })}
      />
      {fresh ? (
        <div className="min-h-0 flex-1 overflow-y-auto px-3 pt-4 pb-5">
          <AskEmpty blank={blank} onPick={send} onStyles={() => setStyles(true)} />
        </div>
      ) : (
        <Conversation>
          {host === null ? (
            <Notice title="Arture is not connected on this server">
              The agent runs as its own service. Locally, start it with{" "}
              <code className="font-mono text-fg">pnpm --filter @arture/agent dev</code> and set{" "}
              <code className="font-mono text-fg">AGENT_HOST</code>.
            </Notice>
          ) : (
            down && (
              <Notice title="Cannot reach Arture">
                Your design is safe. This reconnects on its own, or{" "}
                <button
                  type="button"
                  onClick={link.retry}
                  className="underline underline-offset-2 hover:text-fg focus-visible:outline-2 focus-visible:outline-ring"
                >
                  try now
                </button>
                .
              </Notice>
            )
          )}
          {locals(0)}
          {messages.map((m, i) => {
            const later = i < messages.length - 1 || local.some((l) => l.at > i);
            const from = local.findIndex((l) => l.at > i);
            const asked = messages[i - 1]?.id ?? "";
            return (
              <Fragment key={m.id}>
                <Message
                  m={m}
                  onHover={setHover}
                  running={m === last && (busy || !!ask)}
                  waiting={m === last && !!ask}
                  since={since}
                  took={took.current.get(m.id)}
                  back={
                    m.role === "assistant" &&
                    back(
                      rewind.before(asked),
                      after(i, from < 0 ? local.length : from),
                      later,
                      m.id,
                    )
                  }
                />
                {locals(i + 1)}
              </Fragment>
            );
          })}
          {link.loading && <Loading />}
          {link.waiting && <UserBubble>{link.waiting}</UserBubble>}
          {s.busy && !last && <Thinking />}
          {more && !link.loading && (
            <FollowUps
              items={
                show.left.length
                  ? show.left.map((t) => ({ label: t.label, onPick: () => send(t.prompt) }))
                  : [
                      { label: "Try other styles", onPick: () => setStyles(true) },
                      photo
                        ? { label: "Different photo", onPick: () => send("Use a different photo") }
                        : {
                            label: "Add a photo",
                            onPick: () => send("Add a fitting photo to this"),
                          },
                      {
                        label: "Bolder",
                        onPick: () => send("Bolder: larger type, stronger contrast"),
                      },
                    ]
              }
            />
          )}
          {draft && (
            <>
              <UserBubble>{draft}</UserBubble>
              {host && (
                <DraftPicker
                  engine={engine}
                  pageId={pageId}
                  host={host}
                  docId={docId}
                  brief={draft}
                  onUse={(name, mark) => {
                    note({ text: draft, reply: `Used the ${name} draft`, ok: true, mark });
                    localDocs.name(docId, nameFor(draft));
                    setDraft(null);
                  }}
                  onClose={() => setDraft(null)}
                />
              )}
            </>
          )}
          {!!deck.left.length && !local.some((l) => "deck" in l) && (
            <Notice title={`${deck.left.length} slides are not made yet`}>
              Their outline is still here. <CardAction onClick={deck.rest}>Make them</CardAction>
              <CardAction onClick={deck.crew.stop}>Remove them</CardAction>
            </Notice>
          )}
          {styles && <Variants engine={engine} pageId={pageId} onClose={() => setStyles(false)} />}
          {failed && (
            <div
              role="alert"
              title={error?.message}
              className="flex min-h-9 items-center gap-2.5 rounded-[12px] border border-danger-border py-1 pr-1.5 pl-3 text-sm"
            >
              <TriangleAlert size={14} strokeWidth={1.5} className="shrink-0 text-danger-text" />
              <span className="flex-1">{failed.text}</span>
              {failed.retry && <CardAction onClick={s.retry}>Try again</CardAction>}
            </div>
          )}
        </Conversation>
      )}
      <QueueTray items={queue.items} onRemove={queue.remove} onSend={queue.resume} />
      {ask ? (
        <YourTurn
          key={ask.toolCallId}
          ask={ask}
          describe={(input) => describeBatch(engine, input)}
          draw={(canvas, input, after) => drawBatch(engine, pageId, canvas, input, after)}
          onAnswer={s.answer}
          onApprove={s.approve}
          onReject={s.decline}
        />
      ) : (
        <Composer
          engine={engine}
          focus={asked + sent}
          begin={begin}
          busy={busy}
          offline={down || host === null}
          onSend={send}
          onStop={() => {
            queue.hold();
            if (work) show.stop();
            else if (deck.busy) deck.stop();
            else s.stop();
          }}
          onTyping={setTyping}
          canInstant={(t) => !!instant(t)}
        />
      )}
      {link.line}
    </>
  );
}
