import { Answers, AskUser } from "@arture/ai-client/ask";
import { cn } from "@arture/ui";
import {
  Answered,
  AssistantTurn,
  ChangeRow,
  Elapsed,
  Response,
  RunCard,
  Thinking,
  took,
} from "@arture/ui/agent";
import { getToolName, isToolUIPart, type UIMessage } from "ai";
import { type ReactNode, useMemo } from "react";
import { Asked } from "./piece/asked";
import { factsOf } from "./piece/said";
import { type Phase, readRun, type Words } from "./run";

type Part = UIMessage["parts"][number];
const said = (parts: Part[]) =>
  parts.flatMap((p) => (p.type === "text" && p.text.trim() ? [p] : []));

function Photos({ of }: { of: Phase["photos"] }) {
  const chosen = of.some((p) => p.picked);
  return (
    <div className="flex gap-1 pt-2">
      {of.map((p) => (
        // biome-ignore lint/performance/noImgElement: small remote thumbnails, already sized
        <img
          key={p.src}
          src={p.src}
          alt=""
          className={cn(
            "size-7 rounded-[4px] object-cover transition-opacity duration-(--duration-slow)",
            chosen && !p.picked && "opacity-30",
          )}
        />
      ))}
    </div>
  );
}

export function Message({
  m,
  running,
  waiting,
  since,
  took: ms,
  note,
  back,
  words,
  onHover,
}: {
  m: UIMessage;
  running: boolean;
  // the agent has a question or needs a yes
  waiting: boolean;
  // when this turn began, in ms since epoch, and how long it took once over
  since: number;
  took: number | undefined;
  // where it comes from, when the agent did not make it just now
  note?: string;
  // the way back to before this request
  back: ReactNode;
  // how the work is told, as work on a design when left out
  words?: Words;
  onHover: (ids: string[] | null) => void;
}) {
  const run = useMemo(
    () => readRun(m.parts, running, waiting, words),
    [m.parts, running, waiting, words],
  );
  if (m.role === "user")
    return (
      <Asked
        text={said(m.parts)
          .map((p) => p.text)
          .join("\n")}
        piece={factsOf(m.parts)}
        picture={m.parts.flatMap((p) => (p.type === "file" ? [p.url] : []))[0]}
      />
    );
  const first = m.parts.findIndex(isToolUIPart);
  const [intro, rest] = first < 0 ? [[], m.parts] : [m.parts.slice(0, first), m.parts.slice(first)];
  const reply = said(rest);
  const hover = (ids: string[]) => (on: boolean) => onHover(on && ids.length ? ids : null);
  const text = (p: { text: string; state?: string }, i: number) => (
    <Response key={`${i}`} streaming={running && p.state === "streaming"}>
      {p.text.replace(/\s*—\s*/g, ", ")}
    </Response>
  );
  return (
    <AssistantTurn>
      {said(intro).map(text)}
      {m.parts.map((p) => {
        if (!isToolUIPart(p) || getToolName(p) !== "ask_user") return null;
        const ask = AskUser.safeParse(p.input);
        const got = Answers.safeParse(p.state === "output-available" ? p.output : null);
        if (!ask.success || !got.success) return null;
        const { questions } = ask.data;
        const answers = questions.map((q) => got.data.answers.find((a) => a.q === q.q)?.a ?? "");
        return <Answered key={p.toolCallId} questions={questions} answers={answers} />;
      })}
      {run?.small && (
        <ChangeRow
          state={
            running && !run.changed
              ? waiting
                ? "paused"
                : "running"
              : run.declined
                ? "skipped"
                : run.failed
                  ? "failed"
                  : "done"
          }
          label={run.title}
          note={
            waiting
              ? "Needs your OK"
              : run.declined
                ? "Kept as it was"
                : run.failed
                  ? "Did not work"
                  : undefined
          }
          action={run.changed && !running ? back : undefined}
          onHover={hover(run.phases.flatMap((p) => p.ids))}
        />
      )}
      {run && !run.small && (
        <RunCard
          title={run.title}
          running={running}
          picture={run.picture}
          meta={
            running ? (
              <Elapsed since={since} />
            ) : (
              [
                run.made > 0 &&
                  `${run.made} ${words?.thing ?? "layer"}${run.made === 1 ? "" : "s"}`,
                ms && took(ms),
                note,
              ]
                .filter(Boolean)
                .join(" · ") || "Finished"
            )
          }
          action={run.changed ? back : undefined}
          phases={run.phases.map((p) => ({
            label: p.label,
            state: p.state,
            doing: p.doing,
            media: p.photos.length ? <Photos of={p.photos} /> : undefined,
            onHover: hover(p.ids),
          }))}
        />
      )}
      {running && !waiting && !run && !reply.length && <Thinking />}
      {reply.map(text)}
    </AssistantTurn>
  );
}
