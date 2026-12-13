"use client";

import { Answers, AskUser, type Question } from "@arture/ai-client";
import { Button, cn } from "@arture/ui";
import { Check, CircleHelp } from "lucide-react";
import { motion } from "motion/react";
import { useId, useState } from "react";
import type { z } from "zod";

type Q = z.infer<typeof Question>;
type A = string | string[];
const icon = { size: 14, strokeWidth: 1.5, absoluteStrokeWidth: true };
const chip =
  "rounded-sm border px-2 py-1 text-left text-xs transition-colors duration-(--duration-fast) focus-visible:outline-2 focus-visible:outline-ring";
const on = "border-fg bg-fg text-bg";
const off =
  "border-border hover:border-border-strong hover:bg-surface-hover active:bg-surface-active";
const SWATCHES = ["#111111", "#ffffff", "#c2410c", "#b91c1c", "#ca8a04", "#15803d", "#1d4ed8"];

const iso = (d: Date) => d.toISOString().slice(0, 10);
function quickDates() {
  const t = new Date();
  const sat = new Date(t);
  sat.setDate(t.getDate() + ((6 - t.getDay() + 7) % 7 || 7));
  const tom = new Date(t);
  tom.setDate(t.getDate() + 1);
  return [
    ["Today", iso(t)],
    ["Tomorrow", iso(tom)],
    ["This Saturday", iso(sat)],
  ] as const;
}

const start = (q: Q): A => {
  const pick = q.options?.[q.recommended ?? -1];
  if (q.kind === "many") return pick ? [pick] : [];
  return pick ?? "";
};
const shown = (a: A) =>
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
const filled = (a: A) => (Array.isArray(a) ? a.length > 0 : a.trim() !== "");

// one card for every question of a turn; a single pick-one question sends on click
export function QuestionCard({
  input,
  output,
  onAnswer,
}: {
  input: unknown;
  output: unknown;
  onAnswer?: (answers: { q: string; a: A }[]) => void;
}) {
  const id = useId();
  const parsed = AskUser.safeParse(input);
  const qs = parsed.success ? parsed.data.questions : [];
  const [answers, setAnswers] = useState<A[]>(() => qs.map(start));
  if (!parsed.success) return null;
  const done = Answers.safeParse(output);
  const quick = qs.length === 1 && (qs[0]!.kind ?? "one") === "one";
  const send = (as: A[]) => onAnswer?.(qs.map((q, i) => ({ q: q.q, a: as[i]! })));
  const title = qs.length === 1 ? qs[0]!.q : `${qs.length} quick questions`;

  if (done.success || !onAnswer)
    return (
      <section aria-labelledby={id} className="border-border border-y text-xs">
        <h3 id={id} className="sr-only">
          {title}
        </h3>
        <ul className="divide-y divide-border">
          {qs.map((q, i) => {
            const a = done.success ? done.data.answers[i]?.a : undefined;
            return (
              <li key={q.q} className="flex gap-2 py-1.5">
                <span className="min-w-0 flex-1 text-fg-muted">{q.q}</span>
                <span className="text-right font-medium">
                  {a === undefined ? "Not answered" : shown(a) || "Skipped"}
                </span>
              </li>
            );
          })}
        </ul>
      </section>
    );

  return (
    <motion.section
      initial={{ opacity: 0, y: 4 }}
      animate={{ opacity: 1, y: 0 }}
      aria-labelledby={id}
      className="rounded-md border border-fg text-xs"
    >
      <header className="flex items-center gap-2 px-2.5 pt-2.5">
        <CircleHelp {...icon} className="shrink-0 text-fg-muted" />
        <h3 id={id} className="font-medium leading-snug">
          {title}
        </h3>
      </header>
      <div className="space-y-3 p-2.5">
        {qs.map((q, i) => (
          <fieldset key={q.q} className="space-y-1.5">
            {qs.length > 1 && <legend className="mb-1.5 text-fg-muted">{q.q}</legend>}
            <Field
              q={q}
              value={answers[i]!}
              onChange={(a) => {
                const next = answers.map((x, j) => (j === i ? a : x));
                setAnswers(next);
                if (quick && typeof a === "string" && q.options?.includes(a)) send(next);
              }}
            />
          </fieldset>
        ))}
      </div>
      <footer className="flex items-center justify-end gap-1 border-border border-t px-2.5 py-2">
        <Button size="sm" variant="ghost" onClick={() => send(qs.map(() => "your choice"))}>
          You decide
        </Button>
        {!quick && (
          <Button
            size="sm"
            variant="primary"
            className="bg-fg text-bg hover:bg-fg/85"
            disabled={!answers.every(filled)}
            onClick={() => send(answers)}
          >
            <Check {...icon} />
            Send
          </Button>
        )}
      </footer>
    </motion.section>
  );
}

function Field({ q, value, onChange }: { q: Q; value: A; onChange: (a: A) => void }) {
  const kind = q.kind ?? "one";
  const opts = q.options ?? [];
  if (kind === "one" || kind === "many") {
    const list = [value].flat();
    return (
      <div className="flex flex-wrap gap-1">
        {opts.map((o) => {
          const picked = list.includes(o);
          return (
            <button
              key={o}
              type="button"
              aria-pressed={picked}
              onClick={() =>
                onChange(kind === "one" ? o : picked ? list.filter((x) => x !== o) : [...list, o])
              }
              className={cn(chip, picked ? on : off)}
            >
              {o}
            </button>
          );
        })}
        {q.options?.[q.recommended ?? -1] && (
          <span className="self-center pl-1 text-2xs text-fg-subtle">
            Suggested: {q.options[q.recommended ?? 0]}
          </span>
        )}
      </div>
    );
  }
  if (kind === "date")
    return (
      <div className="flex flex-wrap items-center gap-1">
        {quickDates().map(([label, d]) => (
          <button
            key={label}
            type="button"
            aria-pressed={value === d}
            onClick={() => onChange(d)}
            className={cn(chip, value === d ? on : off)}
          >
            {label}
          </button>
        ))}
        <input
          type="date"
          aria-label={q.q}
          value={typeof value === "string" ? value : ""}
          onChange={(e) => onChange(e.target.value)}
          className="h-7 w-36 rounded-sm border border-border bg-bg px-1.5 text-fg text-xs [color-scheme:light] focus-visible:outline-2 focus-visible:outline-ring dark:[color-scheme:dark]"
        />
      </div>
    );
  if (kind === "color") {
    const sw = opts.filter((o) => /^#[0-9a-f]{6}$/i.test(o));
    return (
      <div className="flex flex-wrap items-center gap-1">
        {(sw.length ? sw : SWATCHES).map((c) => (
          <button
            key={c}
            type="button"
            aria-label={c}
            aria-pressed={value === c}
            onClick={() => onChange(c)}
            style={{ background: c }}
            className={cn(
              "size-6 rounded-sm border border-border-strong focus-visible:outline-2 focus-visible:outline-ring",
              value === c && "ring-2 ring-fg ring-offset-1 ring-offset-bg",
            )}
          />
        ))}
        <input
          type="color"
          aria-label={`${q.q}, any colour`}
          value={typeof value === "string" && value.startsWith("#") ? value : "#c2410c"}
          onChange={(e) => onChange(e.target.value)}
          className="h-6 w-8 cursor-pointer rounded-sm border border-border bg-bg"
        />
      </div>
    );
  }
  return (
    <input
      type="text"
      aria-label={q.q}
      value={typeof value === "string" ? value : ""}
      onChange={(e) => onChange(e.target.value)}
      placeholder="Type an answer"
      className="h-7 w-full rounded-sm border border-border bg-bg px-2 text-xs placeholder:text-fg-muted focus-visible:outline-2 focus-visible:outline-ring"
    />
  );
}
