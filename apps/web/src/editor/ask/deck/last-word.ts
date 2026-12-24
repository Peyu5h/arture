import type { Slide } from "@arture/ai-client";

const list = (n: number[]) =>
  n.length < 2 ? `${n[0]}` : `${n.slice(0, -1).join(", ")} and ${n.at(-1)}`;

// what to know about a deck that is done
export function lastWord({ title, slides }: { title: string; slides: Slide[] }) {
  const own = slides.flatMap((s, i) => (s.sample ? [i + 1] : []));
  return [
    `${title} is ready, and the notes of every slide say what to tell with it.`,
    own.length &&
      `The figures on slide${own.length > 1 ? "s" : ""} ${list(own)} are examples: put in yours.`,
    "Ask for another layout or other words for any slide.",
  ]
    .filter(Boolean)
    .join(" ");
}
