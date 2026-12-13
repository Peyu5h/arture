import { ShowPlan } from "@arture/ai-client";
import { ConfirmCard, PlanCard as KitPlan } from "@arture/ui/agent";
import { useEffect, useRef } from "react";

export function PlanCard({ input, done }: { input: unknown; done: number }) {
  const plan = ShowPlan.safeParse(input);
  if (!plan.success) return null;
  return <KitPlan title={plan.data.title} steps={plan.data.steps} done={done} />;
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
  return (
    <ConfirmCard
      title={`Approve “${label}”?`}
      summary={summary}
      before={<Thumb title="Before" draw={(c) => draw(c, false)} />}
      after={<Thumb title="After" draw={(c) => draw(c, true)} />}
      onApprove={onApprove}
      onReject={onDeny}
    />
  );
}

function Thumb({ title, draw }: { title: string; draw: (c: HTMLCanvasElement) => void }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const paint = useRef(draw);
  paint.current = draw;
  useEffect(() => {
    if (ref.current) paint.current(ref.current);
  }, []);
  return <canvas ref={ref} aria-label={`${title} preview`} className="max-h-full max-w-full" />;
}
