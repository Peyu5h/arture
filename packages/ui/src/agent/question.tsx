"use client";

import { Check, CircleHelp } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useState } from "react";
import { cn } from "../cn";
import { enter } from "./conversation";
import { Fields } from "./question-fields";

export type AskKind = "one" | "many" | "date" | "color" | "text";
export type Ask = { q: string; kind?: AskKind; options?: string[]; recommended?: number };
export type AskAnswer = string | string[];

const start = (q: Ask): AskAnswer => {
  const pick = q.options?.[q.recommended ?? -1];
  if (q.kind === "many") return pick ? [pick] : [];
  return pick ?? "";
};
const filled = (a: AskAnswer) => (Array.isArray(a) ? a.length > 0 : a.trim() !== "");
export const shownAnswer = (a: AskAnswer) =>
  [a]
    .flat()
    .map((x) =>
      /^\d{4}-\d{2}-\d{2}$/.test(x)
        ? new Date(`${x}T00:00`).toLocaleDateString("en-IN", {
            day: "numeric",
            month: "short",
            year: "numeric",
          })
        : x,
    )
    .join(", ");

// questions one at a time; a pick-one question advances on click, the last one sends
export function QuestionCard({
  questions,
  answers,
  onAnswer,
}: {
  questions: Ask[];
  answers?: AskAnswer[];
  onAnswer?: (answers: AskAnswer[]) => void;
}) {
  const label = questions.length === 1 ? questions[0]!.q : `${questions.length} quick questions`;
  const [vals, setVals] = useState<AskAnswer[]>(() => questions.map(start));
  const [at, setAt] = useState(0);
  if (answers || !onAnswer)
    return <Answered label={label} questions={questions} answers={answers} />;
  const q = questions[at]!;
  const last = at === questions.length - 1;
  const quick = (q.kind ?? "one") === "one" && (q.options?.length ?? 0) > 0;
  const next = (vs: AskAnswer[]) => (last ? onAnswer(vs) : setAt(at + 1));
  return (
    <motion.section
      {...enter}
      aria-label={label}
      onKeyDown={(e) => {
        const n = Number(e.key);
        const o = q.options?.[n - 1];
        if (!quick || !o || e.target instanceof HTMLInputElement) return;
        const vs = vals.map((x, j) => (j === at ? o : x));
        setVals(vs);
        next(vs);
      }}
      className="overflow-hidden rounded-[10px] border border-border-strong bg-surface text-xs"
    >
      <header className="flex items-center gap-2 px-2.5 pt-2.5">
        <CircleHelp size={14} strokeWidth={1.5} className="shrink-0 text-fg-muted" />
        <span className="flex-1 text-fg-muted">
          {questions.length > 1 ? `Question ${at + 1} of ${questions.length}` : "Quick question"}
        </span>
        {questions.length > 1 && (
          <span className="flex gap-1" aria-hidden>
            {questions.map((x, i) => (
              <span
                key={x.q}
                className={cn(
                  "h-1 w-3 rounded-full transition-colors",
                  i <= at ? "bg-fg" : "bg-surface-active",
                )}
              />
            ))}
          </span>
        )}
      </header>
      <AnimatePresence mode="wait" initial={false}>
        <motion.div
          key={at}
          initial={{ opacity: 0, x: 12 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: -12 }}
          transition={{ duration: 0.16 }}
          className="px-2.5 pt-1 pb-2"
        >
          <h3 className="mb-1.5 font-medium text-[13px] leading-snug">{q.q}</h3>
          <Fields
            q={q}
            value={vals[at]!}
            onChange={(a) => {
              const vs = vals.map((x, j) => (j === at ? a : x));
              setVals(vs);
              if (quick && typeof a === "string") next(vs);
            }}
          />
        </motion.div>
      </AnimatePresence>
      <footer className="flex items-center gap-1 border-border border-t px-2.5 py-1.5">
        {at > 0 && (
          <button
            type="button"
            onClick={() => setAt(at - 1)}
            className="rounded-sm px-1.5 py-1 text-fg-muted hover:bg-surface-hover hover:text-fg focus-visible:outline-2 focus-visible:outline-ring"
          >
            Back
          </button>
        )}
        <button
          type="button"
          onClick={() => onAnswer(questions.map((_, i) => (i < at ? vals[i]! : "your choice")))}
          className="ml-auto rounded-sm px-1.5 py-1 text-fg-muted hover:bg-surface-hover hover:text-fg focus-visible:outline-2 focus-visible:outline-ring"
        >
          You decide
        </button>
        {!quick && (
          <button
            type="button"
            disabled={!filled(vals[at]!)}
            onClick={() => next(vals)}
            className="inline-flex h-6 items-center gap-1 rounded-sm bg-fg px-2 font-medium text-bg hover:bg-fg/85 focus-visible:outline-2 focus-visible:outline-ring focus-visible:outline-offset-1 disabled:opacity-40"
          >
            {last ? <Check size={12} strokeWidth={2} /> : null}
            {last ? "Send" : "Next"}
          </button>
        )}
      </footer>
    </motion.section>
  );
}

function Answered({
  label,
  questions,
  answers,
}: {
  label: string;
  questions: Ask[];
  answers?: AskAnswer[];
}) {
  return (
    <motion.section
      {...enter}
      aria-label={label}
      className="space-y-0.5 border-border border-l-2 pl-2.5 text-xs"
    >
      <dl className="space-y-0.5">
        {questions.map((q, i) => {
          const a = answers?.[i];
          return (
            <div key={q.q} className="flex gap-2">
              <dt className="min-w-0 flex-1 truncate text-fg-muted">{q.q}</dt>
              <dd className="max-w-[50%] truncate text-right font-medium">
                {a === undefined ? "Not answered" : shownAnswer(a) || "Skipped"}
              </dd>
            </div>
          );
        })}
      </dl>
    </motion.section>
  );
}
