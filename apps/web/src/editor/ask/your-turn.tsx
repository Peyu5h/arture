import { AskUser } from "@arture/ai-client";
import { ConfirmCard, QuestionCard } from "@arture/ui/agent";
import { getToolName, type UIMessage } from "ai";
import { useEffect, useRef } from "react";
import { z } from "zod";

type Tool = Extract<UIMessage["parts"][number], { toolCallId: string }>;

// the agent stopped for you: a question or a yes, where the message box was
export function YourTurn({
  ask,
  describe,
  draw,
  onAnswer,
  onApprove,
  onReject,
}: {
  ask: Tool;
  describe: (input: unknown) => string;
  draw: (canvas: HTMLCanvasElement, input: unknown, after: boolean) => void;
  onAnswer: (answers: { q: string; a: string | string[] }[]) => void;
  onApprove: () => void;
  onReject: () => void;
}) {
  if (getToolName(ask) === "ask_user") {
    const q = AskUser.safeParse(ask.input);
    if (!q.success) return null;
    const { questions } = q.data;
    return (
      <QuestionCard
        questions={questions}
        onAnswer={(as) => onAnswer(questions.map((x, i) => ({ q: x.q, a: as[i]! })))}
      />
    );
  }
  const l = z.object({ label: z.string() }).safeParse(ask.input);
  return (
    <ConfirmCard
      title={l.success ? `${l.data.label}?` : "Make this change?"}
      summary={describe(ask.input)}
      before={<Preview title="Before" draw={(c) => draw(c, ask.input, false)} />}
      after={<Preview title="After" draw={(c) => draw(c, ask.input, true)} />}
      onApprove={onApprove}
      onReject={onReject}
    />
  );
}

function Preview({ title, draw }: { title: string; draw: (c: HTMLCanvasElement) => void }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const paint = useRef(draw);
  paint.current = draw;
  useEffect(() => {
    if (ref.current) paint.current(ref.current);
  }, []);
  return (
    <canvas
      ref={ref}
      aria-label={`${title} preview`}
      className="max-h-full max-w-full rounded-[2px]"
    />
  );
}
