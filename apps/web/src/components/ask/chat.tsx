"use client";

import {
  CardAction,
  ChangeRow,
  Conversation,
  FollowUps,
  type Mood,
  QueueTray,
  Thinking,
  UserBubble,
} from "@arture/ui/agent";
import { Fragment, type ReactNode, useEffect, useRef, useState } from "react";
import { DockHeader, Loading, Notice } from "@/editor/ask/dock-chrome";
import { agentFocus } from "@/editor/ask/focus-store";
import { type LineProps, useLink } from "@/editor/ask/link";
import { Message } from "@/editor/ask/message";
import type { MessageBoxProps } from "@/editor/ask/message-box";
import { Questions } from "@/editor/ask/questions";
import { useQueue } from "@/editor/ask/queue";
import { readRun, type Words } from "@/editor/ask/run";
import { Failure, Offline } from "@/editor/ask/trouble";
import { takeAsk } from "@/lib/first-ask";
import { type Steps, useRewind } from "./rewind";

// a command that was typed and needs no agent
export type Instant = { reply: string; run?: (() => void) | undefined };
export type BoxProps = Omit<MessageBoxProps, "placeholder" | "chip">;
export interface Work {
  id: string;
  // what it is called: the video
  what: string;
  words: Words;
  // while it is being changed
  working: string;
  steps: Steps;
  // the line to the agent, loaded when it is first needed
  live: (line: LineProps) => ReactNode;
  // what a few typed words do here, when they are a command
  instant?: (text: string) => Instant | null;
  // before the first request, and after one
  empty: (send: (text: string) => void) => ReactNode;
  ideas: () => { label: string; prompt: string }[];
  box: (props: BoxProps) => ReactNode;
  // why the agent cannot work on this here
  barred?: { title: string; text: string } | undefined;
}
const none = () => null;

// a typed command that ran without the agent; at is how many messages came before it
type Note = { id: string; at: number; text: string; reply: string; ok: boolean; mark?: unknown };

// the conversation about a document, whatever kind it is
export function AskChat({
  work,
  focus: asked,
  onClose,
}: {
  work: Work;
  // goes up each time someone asks for the message box
  focus: number;
  onClose: () => void;
}) {
  const { what, words, steps, instant = none, barred } = work;
  const link = useLink(work.id, work.live);
  const { host, session: s } = link;
  const { messages, last, ask, down, error, busy, since } = s;
  const { stop } = s;
  const off = host === null || !!barred;
  // a request this server cannot take is not left waiting
  // biome-ignore lint/correctness/useExhaustiveDependencies: once, when it is found out
  useEffect(() => {
    if (barred) stop();
  }, [!!barred]);
  const rewind = useRewind(steps, messages);
  const { undone } = rewind;
  const [notes, setNotes] = useState<Note[]>([]);
  const [hover, setHover] = useState<string[] | null>(null);
  const [cheer, setCheer] = useState(false);
  const [typing, setTyping] = useState(false);
  const [sent, setSent] = useState(0);

  const took = useRef(new Map<string, number>());
  const was = useRef(busy);
  useEffect(() => {
    const finished = was.current && !busy && !error;
    was.current = busy;
    if (!finished || ask) return;
    if (last) took.current.set(last.id, Date.now() - since);
    setCheer(true);
    const t = setTimeout(() => setCheer(false), 1600);
    return () => clearTimeout(t);
  }, [busy, error, last, ask, since]);

  const [mood, label]: [Mood, string] =
    down || error
      ? ["sad", down ? "Offline, reconnecting" : "Something went wrong"]
      : ask
        ? ["asking", "Waiting for you"]
        : s.writing
          ? ["working", work.working]
          : busy
            ? ["thinking", "Thinking"]
            : cheer
              ? ["happy", "Done"]
              : [typing ? "typing" : "idle", "Ready"];

  const focus = (hover ?? s.layers).join();
  useEffect(() => {
    agentFocus.set({ ids: focus ? focus.split(",") : [], working: busy && !hover, mood });
  }, [focus, busy, hover, mood]);
  useEffect(() => () => agentFocus.set({ ids: [], working: false, mood: "idle" }), []);

  const start = (text: string) => {
    const cmd = instant(text);
    if (cmd) {
      const { reply, run } = cmd;
      const ok = !!run;
      const mark = steps.mark();
      run?.();
      const at = messages.length;
      setNotes((all) => [...all, { id: `note_${all.length}`, at, text, reply, ok, mark }]);
      return;
    }
    rewind.mark();
    s.send(text);
  };
  const queue = useQueue({ idle: !busy && !ask && !down, failed: !!error }, start);
  // returns whether the text was taken, so the message box can clear
  const send = (text: string) => {
    const t = text.trim();
    if (!t) return false;
    // typed commands need no agent; they only wait while an edit is being written
    const wait = instant(t) ? s.writing : busy || queue.lined;
    if (!wait && down && !instant(t)) return false;
    if (wait) queue.add(t);
    else start(t);
    setSent((n) => n + 1);
    return true;
  };

  // what was asked for on the dashboard
  // biome-ignore lint/correctness/useExhaustiveDependencies: once, on opening
  useEffect(() => {
    const first = takeAsk(work.id);
    if (first) send(first);
  }, []);

  // going back to a request takes everything after it along
  const back = (id: string, mark: unknown, at: number, note = 0) => {
    if (undone.has(id)) return <span className="px-2 text-fg-subtle text-xs">Undone</span>;
    const later = [
      ...messages.slice(at).map((m) => m.id),
      ...notes.filter((n, i) => n.at > at || (n.at === at && i >= note)).map((n) => n.id),
    ];
    const go = busy ? undefined : rewind.to(mark, later);
    if (!go) return undefined;
    const more = later.length > 1;
    return (
      <CardAction
        onClick={go}
        title={more ? "Undo this and everything after it" : "Undo this change"}
      >
        {more ? "Rewind" : "Undo"}
      </CardAction>
    );
  };
  const notesAt = (at: number) =>
    notes.map((n, i) =>
      n.at === at ? (
        <Fragment key={n.id}>
          <UserBubble>{n.text}</UserBubble>
          <ChangeRow
            state={n.ok ? "instant" : "failed"}
            label={n.reply}
            action={n.ok && back(n.id, n.mark, at, i)}
          />
        </Fragment>
      ) : null,
    );

  const story = last && !busy && !ask && !error ? readRun(last.parts, false, false, words) : null;
  const more = story?.changed && !queue.items.length && !undone.has(last!.id);
  const fresh = !messages.length && !notes.length && !(link.waiting || link.loading || down || off);
  return (
    <>
      <DockHeader status={label} onClose={onClose} />
      {fresh ? (
        <div className="min-h-0 flex-1 overflow-y-auto px-3 pt-4 pb-5">{work.empty(send)}</div>
      ) : (
        <Conversation>
          {host === null && <Offline host={host} down={false} what="design" onRetry={link.retry} />}
          {barred && <Notice title={barred.title}>{barred.text}</Notice>}
          {down && <Away what={what} onRetry={link.retry} />}
          {notesAt(0)}
          {messages.map((m, i) => (
            <Fragment key={m.id}>
              <Message
                m={m}
                words={words}
                onHover={setHover}
                running={m === last && (busy || !!ask)}
                waiting={m === last && !!ask}
                since={since}
                took={took.current.get(m.id)}
                back={
                  m.role === "assistant" &&
                  back(m.id, rewind.before(messages[i - 1]?.id ?? ""), i, notes.length)
                }
              />
              {notesAt(i + 1)}
            </Fragment>
          ))}
          {link.loading && <Loading />}
          {link.waiting && <UserBubble>{link.waiting.text}</UserBubble>}
          {busy && !last && <Thinking />}
          {more && !link.loading && (
            <FollowUps
              items={work.ideas().map(({ label, prompt }) => ({
                label,
                onPick: () => send(prompt),
              }))}
            />
          )}
          {error && <Failure error={error} onRetry={s.retry} />}
        </Conversation>
      )}
      <QueueTray items={queue.items} onRemove={queue.remove} onSend={queue.resume} />
      {ask ? (
        <Questions key={ask.toolCallId} input={ask.input} onAnswer={s.answer} />
      ) : (
        work.box({
          focus: asked + sent,
          busy,
          offline: down || off,
          onSend: send,
          onStop: () => {
            queue.hold();
            s.stop();
          },
          onTyping: setTyping,
          canInstant: (t) => !!instant(t),
        })
      )}
      {link.line}
    </>
  );
}

function Away({ what, onRetry }: { what: string; onRetry: () => void }) {
  return (
    <Notice title="Cannot reach Arture">
      Your {what} is safe. This reconnects on its own, or{" "}
      <button
        type="button"
        onClick={onRetry}
        className="underline underline-offset-2 hover:text-fg focus-visible:outline-2 focus-visible:outline-ring"
      >
        try now
      </button>
      .
    </Notice>
  );
}
