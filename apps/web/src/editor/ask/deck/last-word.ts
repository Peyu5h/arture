import type { Slide } from "@arture/ai-client";

const list = (n: number[]) =>
  n.length < 2 ? `${n[0]}` : `${n.slice(0, -1).join(", ")} and ${n.at(-1)}`;

const on = (n: number[]) => `The figures on slide${n.length > 1 ? "s" : ""} ${list(n)}`;

// 1,200 and 1200 are the same; a single digit counts steps more often than it states a fact
const figures = (text: string) =>
  (text.match(/\d[\d.,]*/g) ?? [])
    .map((n) => n.replace(/,|[.,]+$/g, ""))
    .filter((n) => n.length > 1);
const read = ({ title, message, facts, chart }: Slide) =>
  [title, message, ...facts, ...chart.labels, ...chart.series.flatMap((s) => s.values)].join(" ");

// what to know about a deck that is done. said is all the person wrote for it
export function lastWord({ title, slides }: { title: string; slides: Slide[] }, said: string) {
  const own = slides.flatMap((s, i) => (s.sample ? [i + 1] : []));
  const given = new Set(figures(said));
  const recalled = slides.flatMap((s, i) =>
    !s.sample && figures(read(s)).some((n) => !given.has(n)) ? [i + 1] : [],
  );
  return [
    `${title} is ready, and the notes of every slide say what to tell with it.`,
    own.length && `${on(own)} are examples: put in yours.`,
    recalled.length && `${on(recalled)} are not from you: check them before you present.`,
    "Ask for another layout or other words for any slide.",
  ]
    .filter(Boolean)
    .join(" ");
}
