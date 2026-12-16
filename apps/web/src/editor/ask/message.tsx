import { needsApproval } from "@arture/ai-client";
import { AssistantTurn, Response, UserBubble } from "@arture/ui/agent";
import { getToolName, isToolUIPart, type UIMessage } from "ai";
import { RotateCcw, TriangleAlert, Zap } from "lucide-react";
import { z } from "zod";
import { ApproveCard, PlanCard } from "./cards";
import { QuestionCard } from "./questions";
import { type Part, WorkLog, WRITES } from "./work-log";

const icon = { size: 13, strokeWidth: 1.5, absoluteStrokeWidth: true };

export type Approval = {
  describe: (input: unknown) => string;
  draw: (canvas: HTMLCanvasElement, input: unknown, after: boolean) => void;
  approve: (toolCallId: string, input: unknown) => void;
  deny: (toolCallId: string) => void;
};
type Answer = { q: string; a: string | string[] };

const waitsForApproval = (p: Part) =>
  isToolUIPart(p) && p.state === "input-available" && !!needsApproval(getToolName(p), p.input);

// consecutive steps fold into one work log; plans, questions, approvals and replies stand alone
function segments(parts: Part[]) {
  const out: ({ log: Part[] } | { part: Part })[] = [];
  for (const p of parts) {
    const card =
      p.type === "text" ||
      (isToolUIPart(p) && ["show_plan", "ask_user"].includes(getToolName(p))) ||
      waitsForApproval(p);
    const loggable = p.type === "reasoning" || isToolUIPart(p);
    const last = out.at(-1);
    if (card) {
      if (p.type !== "text" || p.text.trim()) out.push({ part: p });
    } else if (loggable) {
      if (last && "log" in last) last.log.push(p);
      else out.push({ log: [p] });
    }
  }
  return out;
}

export function Message({
  m,
  running,
  undone,
  onUndo,
  onAnswer,
  onHover,
  onRestore,
  approval,
}: {
  m: UIMessage;
  running: boolean;
  undone: ReadonlySet<string>;
  onUndo: (toolCallId: string) => void;
  onAnswer?: (toolCallId: string, answers: Answer[]) => void;
  onHover?: (ids: string[] | null) => void;
  // set while undoing back to this message would change the design
  onRestore?: () => void;
  approval?: Approval;
}) {
  if (m.role === "user")
    return (
      <div className="group/u flex flex-col items-end gap-0.5">
        <UserBubble>
          {m.parts
            .filter((p) => p.type === "text")
            .map((p) => p.text)
            .join("\n")}
        </UserBubble>
        {onRestore && (
          <button
            type="button"
            onClick={onRestore}
            className="flex items-center gap-1 rounded-sm px-1.5 py-0.5 text-2xs text-fg-subtle opacity-0 transition-opacity hover:text-fg focus-visible:opacity-100 focus-visible:outline-2 focus-visible:outline-ring active:text-fg group-hover/u:opacity-100 pointer-coarse:opacity-100"
          >
            <RotateCcw size={11} strokeWidth={1.5} absoluteStrokeWidth />
            Restore to before this
          </button>
        )}
      </div>
    );
  const segs = segments(m.parts);
  return (
    <AssistantTurn>
      {segs.map((s, i) => {
        if ("log" in s)
          return (
            <WorkLog
              // biome-ignore lint/suspicious/noArrayIndexKey: segments only ever append
              key={`log${i}`}
              parts={s.log}
              active={running && i === segs.length - 1}
              undone={undone}
              onUndo={onUndo}
              onHover={onHover}
            />
          );
        const p = s.part;
        if (p.type === "text")
          return (
            // biome-ignore lint/suspicious/noArrayIndexKey: message parts only ever append
            <Response key={`t${i}`} streaming={running && p.state === "streaming"}>
              {p.text}
            </Response>
          );
        if (!isToolUIPart(p)) return null;
        const name = getToolName(p);
        if (name === "show_plan") {
          const after = m.parts.slice(m.parts.indexOf(p) + 1);
          const steps = after.some((x) => x.type === "text" && x.text.trim())
            ? Number.POSITIVE_INFINITY
            : after.filter(
                (x) =>
                  isToolUIPart(x) && x.state === "output-available" && WRITES.has(getToolName(x)),
              ).length + 1;
          return <PlanCard key={p.toolCallId} input={p.input} done={steps} />;
        }
        if (name === "ask_user")
          return (
            <QuestionCard
              key={p.toolCallId}
              input={p.input}
              output={p.state === "output-available" ? p.output : undefined}
              onAnswer={
                p.state === "input-available" && onAnswer
                  ? (a) => onAnswer(p.toolCallId, a)
                  : undefined
              }
            />
          );
        if (!approval) return null;
        const input = p.input;
        const l = z.object({ label: z.string() }).safeParse(input);
        return (
          <ApproveCard
            key={p.toolCallId}
            label={l.success ? l.data.label : "this change"}
            summary={approval.describe(input)}
            draw={(c, after) => approval.draw(c, input, after)}
            onApprove={() => approval.approve(p.toolCallId, input)}
            onDeny={() => approval.deny(p.toolCallId)}
          />
        );
      })}
    </AssistantTurn>
  );
}

// an editor command typed into the chat, run without the agent
export function Instant(p: {
  text: string;
  reply: string;
  ok: boolean;
  undo: boolean;
  undone: boolean;
  onUndo: () => void;
}) {
  return (
    <>
      <UserBubble>{p.text}</UserBubble>
      <div className="flex h-6 items-center gap-2 px-1 text-xs">
        {p.ok ? (
          <Zap {...icon} className="shrink-0 text-fg-subtle" />
        ) : (
          <TriangleAlert {...icon} className="shrink-0 text-fg-subtle" />
        )}
        <span className="min-w-0 flex-1 truncate">{p.reply}</span>
        {p.ok && <span className="text-fg-subtle">Instant</span>}
        {p.undone ? (
          <span className="text-fg-subtle">Undone</span>
        ) : (
          p.undo && (
            <button
              type="button"
              onClick={p.onUndo}
              className="rounded-sm px-1 text-fg-muted hover:bg-surface-hover hover:text-fg focus-visible:outline-2 focus-visible:outline-ring"
            >
              Undo
            </button>
          )
        )}
      </div>
    </>
  );
}
