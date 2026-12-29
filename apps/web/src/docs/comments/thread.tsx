import { cn, Tooltip } from "@arture/ui";
import { Check, RotateCcw, Trash2 } from "lucide-react";
import type { ReactNode } from "react";
import { chip, ic } from "../ui/use-editor";
import { ago } from "./ago";
import { Composer } from "./composer";
import { isMe, nameOf } from "./me";
import type { By, Thread } from "./store";

export type Acts = {
  onReply: (id: string, text: string) => void;
  onDone: (t: Thread, done: boolean) => void;
  onRemove: (t: Thread) => void;
};

// one comment with its answers. only the chosen one shows all of them and can be answered
export function ThreadCard({
  thread,
  me,
  on,
  gone,
  now,
  onOpen,
  acts,
}: {
  thread: Thread;
  me: By;
  on: boolean;
  // the words it was about are not in the page any more
  gone: boolean;
  now: number;
  onOpen: () => void;
  acts: Acts;
}) {
  const { notes, quote, done } = thread;
  const first = notes[0]!;
  const shown = on ? notes : [first];
  const act = (label: string, icon: ReactNode, run: () => void) => (
    <Tooltip label={label}>
      <button type="button" aria-label={label} onClick={run} className={cn(chip, "size-6")}>
        {icon}
      </button>
    </Tooltip>
  );
  return (
    <article
      aria-label={`Comment by ${nameOf(me, first.by)}`}
      className={cn(
        "group relative rounded-md border border-border bg-surface p-2.5 text-sm transition-colors duration-(--duration-fast)",
        on ? "border-border-control bg-surface-raised" : "hover:border-border-strong",
      )}
    >
      {!on && (
        <button
          type="button"
          aria-label={`Open the comment on ${quote}`}
          onClick={onOpen}
          className="absolute inset-0 rounded-md focus-visible:outline-2 focus-visible:outline-ring"
        />
      )}
      <div
        className={cn(
          "absolute top-1.5 right-1.5 flex bg-inherit",
          !on && "doc-note-acts opacity-0 group-focus-within:opacity-100 group-hover:opacity-100",
        )}
      >
        {on &&
          notes.every((n) => isMe(me, n.by)) &&
          act("Delete comment", <Trash2 {...ic} size={14} />, () => acts.onRemove(thread))}
        {done
          ? act("Reopen", <RotateCcw {...ic} size={14} />, () => acts.onDone(thread, false))
          : act("Resolve", <Check {...ic} />, () => acts.onDone(thread, true))}
      </div>
      {(gone || done) && (
        <p className="mb-1.5 line-clamp-2 border-border-strong border-l-2 pr-12 pl-2 text-fg-muted text-xs">
          {quote}
        </p>
      )}
      <ul className="space-y-2.5">
        {shown.map((n) => (
          <li key={n.id}>
            <p className="flex items-baseline gap-1.5 pr-12">
              <span className="truncate font-medium">{nameOf(me, n.by)}</span>
              <time
                dateTime={new Date(n.at).toISOString()}
                title={new Date(n.at).toLocaleString()}
                className="shrink-0 text-fg-subtle text-xs"
              >
                {ago(n.at, now)}
              </time>
            </p>
            <p className={cn("mt-0.5 whitespace-pre-wrap break-words", !on && "line-clamp-3")}>
              {n.text}
            </p>
          </li>
        ))}
      </ul>
      {!on && notes.length > 1 && (
        <p className="mt-1.5 text-fg-muted text-xs">
          {notes.length === 2 ? "1 reply" : `${notes.length - 1} replies`}
        </p>
      )}
      {on && !done && (
        <div className="mt-2.5">
          <Composer label="Reply" send="Reply" onSend={(text) => acts.onReply(thread.id, text)} />
        </div>
      )}
    </article>
  );
}
