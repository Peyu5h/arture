import { ShowPlan } from "@arture/ai-client";
import { Button, cn } from "@arture/ui";
import { Check, ListChecks, ShieldCheck } from "lucide-react";
import { useEffect, useId, useRef } from "react";

const icon = { size: 14, strokeWidth: 1.5, absoluteStrokeWidth: true };

// steps tick off as the turn's edits land; all of them once the agent replies
export function PlanCard({ input, done }: { input: unknown; done: number }) {
  const plan = ShowPlan.safeParse(input);
  if (!plan.success) return null;
  const { title, steps } = plan.data;
  return (
    <section aria-label="Plan" className="border-border border-y text-xs">
      <header className="flex items-center gap-2 border-border border-b py-1.5">
        <ListChecks {...icon} className="shrink-0 text-fg-muted" />
        <h3 className="min-w-0 flex-1 truncate font-medium">{title}</h3>
        <span className="text-fg-subtle tabular-nums">
          {Math.min(done, steps.length)}/{steps.length}
        </span>
      </header>
      <ol className="space-y-1 py-2">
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

// destructive or bulk writes wait here; before and after are drawn from the live page
export function ApproveCard({
  label,
  summary,
  draw,
  onApprove,
  onDeny,
}: {
  label: string;
  summary: string;
  draw: (canvas: HTMLCanvasElement, after: boolean) => void;
  onApprove: () => void;
  onDeny: () => void;
}) {
  const id = useId();
  return (
    <section aria-labelledby={id} className="rounded-sm border border-fg text-xs">
      <header className="flex items-start gap-2 px-2 pt-2 pb-1.5">
        <ShieldCheck {...icon} className="mt-px shrink-0 text-fg-muted" />
        <div className="min-w-0">
          <h3 id={id} className="font-medium leading-snug">
            Approve “{label}”?
          </h3>
          <p className="mt-0.5 text-fg-muted">{summary}</p>
        </div>
      </header>
      <div className="grid grid-cols-2 gap-2 px-2">
        <Thumb title="Before" draw={(c) => draw(c, false)} />
        <Thumb title="After" draw={(c) => draw(c, true)} />
      </div>
      <div className="flex justify-end gap-1 p-2">
        <Button size="sm" variant="secondary" onClick={onDeny}>
          Keep as is
        </Button>
        <Button
          size="sm"
          variant="primary"
          className="bg-fg text-bg hover:bg-fg/85"
          onClick={onApprove}
        >
          Approve
        </Button>
      </div>
    </section>
  );
}

function Thumb({ title, draw }: { title: string; draw: (c: HTMLCanvasElement) => void }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const paint = useRef(draw);
  paint.current = draw;
  useEffect(() => {
    if (ref.current) paint.current(ref.current);
  }, []);
  return (
    <figure className="space-y-1">
      <div className="grid aspect-square place-items-center rounded-sm border border-border bg-surface-hover p-1">
        <canvas ref={ref} aria-label={`${title} preview`} className="max-h-full max-w-full" />
      </div>
      <figcaption className="text-fg-subtle">{title}</figcaption>
    </figure>
  );
}
