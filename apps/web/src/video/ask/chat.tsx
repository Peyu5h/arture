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
import dynamic from "next/dynamic";
import { Fragment, useEffect, useRef, useState } from "react";
import { DockHeader, Loading } from "@/editor/ask/dock-chrome";
import { agentFocus } from "@/editor/ask/focus-store";
import { useLink } from "@/editor/ask/link";
import { Message } from "@/editor/ask/message";
import { phraseBook } from "@/editor/ask/phrases";
import { Questions } from "@/editor/ask/questions";
import { useQueue } from "@/editor/ask/queue";
import { useRewind } from "@/editor/ask/rewind";
import { readRun } from "@/editor/ask/run";
import { Failure, Offline } from "@/editor/ask/trouble";
import { takeAsk } from "@/lib/first-ask";
import { COMMANDS, type Ctx } from "../commands";
import { useSession } from "../use-session";
import { Box } from "./box";
import { AskEmpty, nextIdeas } from "./ideas";
import { VIDEO } from "./words";

const Live = dynamic(() => import("./live").then((m) => m.Live), { ssr: false });
// "cut" alone may mean the scissors or the clipboard
const instant = phraseBook(
  COMMANDS.filter((c) => c.id !== "cut"),
  {
    remove: "delete",
    "undo that": "undo",
    "go back": "undo",
    "split here": "split",
    "cut here": "split",
    pause: "play",
    "fit to screen": "zoom-fit",
  },
);
// a typed command that ran without the agent; at is how many messages came before it
type Note = { id: string; at: number; text: string; reply: string; ok: boolean; mark?: unknown };

export function Chat({
  ctx,
  focus: asked,
  onClose,
}: {
  ctx: Ctx;
  // goes up each time someone asks for the message box
  focus: number;
  onClose: () => void;
}) {
  const { session } = ctx;
  const { tl } = session;
  useSession(session);
  const link = useLink(session.id, (line) => <Live {...line} session={session} />);
  const { host, session: s } = link;
  const { messages, last, ask, down, error, busy, since } = s;
  const rewind = useRewind(tl, messages);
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
          ? ["working", "Editing the timeline"]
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
      const ok = cmd.when?.(ctx) ?? true;
      const mark = tl.history.mark();
      if (ok) cmd.run(ctx);
      const reply = ok ? cmd.label.replace("…", "") : "Select a clip first";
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
    const first = takeAsk(session.id);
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

  const story = last && !busy && !ask && !error ? readRun(last.parts, false, false, VIDEO) : null;
  const more = story?.changed && !queue.items.length && !undone.has(last!.id);
  const fresh =
    !messages.length && !notes.length && !(link.waiting || link.loading || down || host === null);
  return (
    <>
      <DockHeader status={label} onClose={onClose} />
      {fresh ? (
        <div className="min-h-0 flex-1 overflow-y-auto px-3 pt-4 pb-5">
          <AskEmpty empty={!tl.store.end} onPick={send} />
        </div>
      ) : (
        <Conversation>
          <Offline host={host} down={down} what="video" onRetry={link.retry} />
          {notesAt(0)}
          {messages.map((m, i) => (
            <Fragment key={m.id}>
              <Message
                m={m}
                words={VIDEO}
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
              items={nextIdeas(tl).map(({ label, prompt }) => ({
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
        <Box
          session={session}
          focus={asked + sent}
          busy={busy}
          offline={down || host === null}
          onSend={send}
          onStop={() => {
            queue.hold();
            s.stop();
          }}
          onTyping={setTyping}
          canInstant={(t) => !!instant(t)}
        />
      )}
      {link.line}
    </>
  );
}
