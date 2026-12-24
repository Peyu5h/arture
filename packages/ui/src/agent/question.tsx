"use client";

import { ArrowRight, ChevronLeft, ChevronRight } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { cn } from "../cn";
import { enter, UserBubble } from "./conversation";
import { Fields } from "./question-fields";

export type AskKind = "one" | "many" | "date" | "color" | "text";
export type Ask = { q: string; kind?: AskKind; options?: string[]; recommended?: number };
export type AskAnswer = string | string[];

const start = (q: Ask): AskAnswer => {
  const pick = q.options?.[q.recommended ?? -1];
  if (q.kind === "many") return pick ? [pick] : [];
  return "";
};
const filled = (a: AskAnswer) => (Array.isArray(a) ? a.length > 0 : a.trim() !== "");
export const shownAnswer = (a: AskAnswer) =>
  [a]
    .flat()
    .map((x) =>
      /^\d{4}-\d{2}-\d{2}$/.test(x)
        ? new Date(`${x}T00:00`).toLocaleDateString("en-GB", {
            day: "numeric",
            month: "short",
            year: "numeric",
          })
        : x,
    )
    .join(", ");
const labelOf = (qs: Ask[]) => (qs.length === 1 ? qs[0]!.q : `${qs.length} quick questions`);
const nav =
  "grid size-6 place-items-center rounded-[6px] text-fg-muted transition-colors hover:bg-surface-hover hover:text-fg focus-visible:outline-2 focus-visible:outline-ring active:bg-surface-active disabled:pointer-events-none disabled:opacity-35";

// the agent's questions, one at a time, where the message box was; number keys pick an option
export function QuestionCard({
  questions,
  onAnswer,
}: {
  questions: Ask[];
  onAnswer: (answers: AskAnswer[]) => void;
}) {
  const ref = useRef<HTMLElement>(null);
  const [vals, setVals] = useState<AskAnswer[]>(() => questions.map(start));
  const [at, setAt] = useState(0);
  const q = questions[at]!;
  const last = at === questions.length - 1;
  const quick = (q.kind ?? "one") === "one" && (q.options?.length ?? 0) > 0;
  const set = (a: AskAnswer) => {
    const vs = vals.map((x, j) => (j === at ? a : x));
    setVals(vs);
    return vs;
  };
  const next = (vs = vals) =>
    last ? onAnswer(vs.map((v) => (filled(v) ? v : "your choice"))) : setAt(at + 1);
  // keys work at once, unless the user is busy somewhere else on the page
  useEffect(() => {
    if (document.activeElement === document.body) ref.current?.focus({ preventScroll: true });
  }, []);
  return (
    <motion.section
      {...enter}
      ref={ref}
      tabIndex={-1}
      aria-label={labelOf(questions)}
      onKeyDown={(e) => {
        const o = q.options?.[Number(e.key) - 1];
        if (!quick || !o || e.target instanceof HTMLInputElement) return;
        next(set(o));
      }}
      className="mx-3 mb-3 shrink-0 overflow-hidden rounded-[12px] border border-border-strong bg-surface-raised shadow-md outline-none"
    >
      <AnimatePresence mode="wait" initial={false}>
        <motion.div
          key={at}
          initial={{ opacity: 0, x: 16 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: -16 }}
          transition={{ duration: 0.14 }}
          className="flex flex-col gap-2.5 p-3"
        >
          <h3 className="font-medium text-sm">{q.q}</h3>
          <Fields
            q={q}
            value={vals[at]!}
            onChange={(a) => {
              const vs = set(a);
              if (quick && typeof a === "string" && q.options!.includes(a)) next(vs);
            }}
            onEnter={() => next()}
          />
        </motion.div>
      </AnimatePresence>
      <footer className="flex h-11 items-center gap-1 border-border border-t px-2">
        {questions.length > 1 && (
          <>
            <button
              type="button"
              aria-label="Previous question"
              disabled={at === 0}
              onClick={() => setAt(at - 1)}
              className={nav}
            >
              <ChevronLeft size={15} strokeWidth={1.5} />
            </button>
            <span className="text-fg-muted text-xs tabular-nums">
              {at + 1} of {questions.length}
            </span>
            <button
              type="button"
              aria-label="Next question"
              disabled={last}
              onClick={() => setAt(at + 1)}
              className={nav}
            >
              <ChevronRight size={15} strokeWidth={1.5} />
            </button>
          </>
        )}
        <button
          type="button"
          onClick={() => onAnswer(vals.map((v, i) => (i < at && filled(v) ? v : "your choice")))}
          className="ml-auto h-7 rounded-[6px] px-2.5 text-fg-muted text-xs transition-colors hover:bg-surface-hover hover:text-fg focus-visible:outline-2 focus-visible:outline-ring active:bg-surface-active"
        >
          You decide
        </button>
        <button
          type="button"
          disabled={!filled(vals[at]!)}
          onClick={() => next()}
          className={cn(
            "flex h-7 items-center gap-1 rounded-[6px] bg-fg px-2.5 font-medium text-bg text-xs transition-colors hover:bg-fg/85",
            "focus-visible:outline-2 focus-visible:outline-ring focus-visible:outline-offset-1 disabled:bg-surface-active disabled:text-fg-subtle",
          )}
        >
          {last ? "Send" : "Next"}
          {!last && <ArrowRight size={12} strokeWidth={2} />}
        </button>
      </footer>
    </motion.section>
  );
}

// afterwards the answers read as something you said
export function Answered({ questions, answers }: { questions: Ask[]; answers: AskAnswer[] }) {
  return (
    <UserBubble label={labelOf(questions)}>
      <dl className="flex flex-col gap-2">
        {questions.map((q, i) => (
          <div key={q.q}>
            <dt className="text-fg-muted text-xs">{q.q}</dt>
            <dd>{shownAnswer(answers[i] ?? "") || "Skipped"}</dd>
          </div>
        ))}
      </dl>
    </UserBubble>
  );
}
