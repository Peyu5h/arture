"use client";

import { Answers, AskUser } from "@arture/ai-client";
import { type AskAnswer, QuestionCard as KitQuestion } from "@arture/ui/agent";

// ask_user input and output mapped onto the kit card
export function QuestionCard({
  input,
  output,
  onAnswer,
}: {
  input: unknown;
  output: unknown;
  onAnswer?: (answers: { q: string; a: AskAnswer }[]) => void;
}) {
  const parsed = AskUser.safeParse(input);
  if (!parsed.success) return null;
  const qs = parsed.data.questions;
  const done = Answers.safeParse(output);
  return (
    <KitQuestion
      questions={qs}
      answers={
        done.success
          ? qs.map((q) => done.data.answers.find((a) => a.q === q.q)?.a ?? "")
          : undefined
      }
      onAnswer={onAnswer && ((as) => onAnswer(qs.map((q, i) => ({ q: q.q, a: as[i]! }))))}
    />
  );
}
