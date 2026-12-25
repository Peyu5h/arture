import { AskUser } from "@arture/ai-client/ask";
import { QuestionCard } from "@arture/ui/agent";

export type Answer = { q: string; a: string | string[] };

// what the agent needs to know, where the message box was
export function Questions({
  input,
  onAnswer,
}: {
  input: unknown;
  onAnswer: (answers: Answer[]) => void;
}) {
  const ask = AskUser.safeParse(input);
  if (!ask.success) return null;
  const { questions } = ask.data;
  return (
    <QuestionCard
      questions={questions}
      onAnswer={(as) => onAnswer(questions.map((x, i) => ({ q: x.q, a: as[i]! })))}
    />
  );
}
