import { AskUser, ShowPlan } from "@arture/ai-client";
import { cn } from "@arture/ui";
import { Check, CircleHelp, ListChecks } from "lucide-react";
import { useId } from "react";
import { z } from "zod";

const icon = { size: 14, strokeWidth: 1.5, absoluteStrokeWidth: true };

// steps tick off as the turn's edits land; all of them once the agent replies
export function PlanCard({ input, done }: { input: unknown; done: number }) {
  const plan = ShowPlan.safeParse(input);
  if (!plan.success) return null;
  const { title, steps } = plan.data;
  return (
    <section aria-label="Plan" className="rounded-sm border border-border text-xs">
      <header className="flex items-center gap-2 border-border border-b px-2 py-1.5">
        <ListChecks {...icon} className="shrink-0 text-fg-muted" />
        <h3 className="min-w-0 flex-1 truncate font-medium">{title}</h3>
        <span className="text-fg-subtle tabular-nums">
          {Math.min(done, steps.length)}/{steps.length}
        </span>
      </header>
      <ol className="space-y-1 p-2">
        {steps.map((s, i) => {
          const ok = i < done;
          const now = i === done;
          return (
            // biome-ignore lint/suspicious/noArrayIndexKey: steps are fixed once shown
            <li key={i} className="flex items-start gap-2">
              <span
                className={cn(
                  "mt-px grid size-3.5 shrink-0 place-items-center rounded-full border",
                  ok ? "border-fg bg-fg text-bg" : "border-border-strong",
                  now && "animate-pulse",
                )}
              >
                {ok && <Check size={10} strokeWidth={2} />}
              </span>
              <span className={cn(ok ? "text-fg-muted" : "text-fg")}>{s}</span>
            </li>
          );
        })}
      </ol>
    </section>
  );
}

const Answered = z.object({ answer: z.string() });

export function AskCard({
  input,
  output,
  onAnswer,
}: {
  input: unknown;
  output: unknown;
  onAnswer?: (answer: string) => void;
}) {
  const id = useId();
  const q = AskUser.safeParse(input);
  if (!q.success) return null;
  const answered = Answered.safeParse(output);
  const pending = !answered.success && onAnswer;
  return (
    <section
      aria-labelledby={id}
      className={cn("rounded-sm border text-xs", pending ? "border-fg" : "border-border")}
    >
      <header className="flex items-start gap-2 px-2 pt-2 pb-1.5">
        <CircleHelp {...icon} className="mt-px shrink-0 text-fg-muted" />
        <h3 id={id} className="font-medium leading-snug">
          {q.data.question}
        </h3>
      </header>
      <div className="flex flex-wrap gap-1 px-2 pb-2">
        {q.data.options.map((o, i) => {
          const picked = answered.success && answered.data.answer === o;
          const rec = i === (q.data.recommended ?? -1);
          return (
            <button
              key={o}
              type="button"
              disabled={!pending}
              aria-pressed={picked}
              onClick={() => onAnswer?.(o)}
              className={cn(
                "rounded-sm border px-2 py-1 text-left",
                picked
                  ? "border-fg bg-fg text-bg"
                  : "border-border hover:border-border-strong hover:bg-surface-hover active:bg-surface-active",
                "focus-visible:outline-2 focus-visible:outline-ring disabled:cursor-default",
                !pending && !picked && "text-fg-subtle hover:border-border hover:bg-transparent",
              )}
            >
              {o}
              {rec && pending && <span className="ml-1 text-fg-subtle">Recommended</span>}
            </button>
          );
        })}
      </div>
      {!answered.success && !onAnswer && <p className="px-2 pb-2 text-fg-subtle">Not answered</p>}
    </section>
  );
}
