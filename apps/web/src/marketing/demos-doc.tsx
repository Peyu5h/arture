"use client";

import { cn } from "@arture/ui";
import { Check, Heading2, Image, Table } from "lucide-react";
import type { AnimationSequence } from "motion/react";
import { hand, t0, useLoop } from "./loop";
import { Pointer } from "./pointer";

const you = (
  <span data-s="you" className="pointer-events-none absolute top-0 left-0 z-10">
    <Pointer label="You" />
  </span>
);

const TITLE = "Q4 launch brief";
const MENU = [
  { icon: Heading2, name: "Heading" },
  { icon: Image, name: "Image" },
  { icon: Table, name: "Table" },
];
const ROWS = [
  ["Format", "Owner", "Due"],
  ["Poster", "Ana", "Oct 4"],
  ["Story", "Agent", "Oct 5"],
];

const TODO: [boolean, string][] = [
  [true, "Pick the hero photo"],
  [false, "Approve the story copy"],
];

// docs: the title types, a slash command inserts a table
export function DocDemo() {
  const scope = useLoop(({ q, point, go, press, w, h }) => {
    const title = q("title");
    const typeTitle = (v: number) => {
      if (title) title.textContent = TITLE.slice(0, Math.round(v));
    };
    const row = q("item-0")?.offsetHeight ?? 24;
    return [
      ["[data-s=you]", { x: w * 0.8, y: h * 1.05, opacity: 0, scale: 1 }, t0],
      ["[data-s=slash]", { opacity: 0 }, t0],
      ["[data-s=menu]", { opacity: 0, y: -4 }, t0],
      ["[data-s=hl]", { y: 0 }, t0],
      ...ROWS.map((_, i): AnimationSequence[number] => [
        `[data-s=row-${i}]`,
        { opacity: 0, y: -4 },
        t0,
      ]),
      [typeTitle, [0, 0], t0],
      [typeTitle, [0, TITLE.length], { duration: 1, ease: "linear", at: 0.3 }],
      ["[data-s=you]", { opacity: [0, 1] }, { duration: 0.2 }],
      ...go("you", point("slash", 0, 0.6), 0.8, "<"),
      ...press("you"),
      ["[data-s=slash]", { opacity: [0, 1] }, { duration: 0.05 }],
      ["[data-s=menu]", { opacity: [0, 1], y: [-4, 0] }, { duration: 0.2, at: "+0.15" }],
      ["[data-s=hl]", { y: [0, row] }, { duration: 0.18, at: "+0.35" }],
      ["[data-s=hl]", { y: [row, row * 2] }, { duration: 0.18, at: "+0.25" }],
      ...go("you", point("item-2"), 0.5, "<"),
      ...press("you"),
      ["[data-s=menu]", { opacity: [1, 0] }, { duration: 0.12 }],
      ["[data-s=slash]", { opacity: [1, 0] }, { duration: 0.05, at: "<" }],
      ...ROWS.map((_, i): AnimationSequence[number] => [
        `[data-s=row-${i}]`,
        { opacity: [0, 1], y: [-4, 0] },
        { duration: 0.3, ease: hand, at: i === 0 ? "+0.05" : "-0.18" },
      ]),
      ["[data-s=you]", { opacity: [1, 1] }, { duration: 2.4 }],
    ];
  });

  return (
    <div ref={scope} className="demo h-full bg-canvas p-4">
      <div className="paper h-full border border-border px-6 py-5">
        <h4 data-s="title" className="font-display text-2xl">
          {TITLE}
        </h4>
        <p className="mt-2 text-fg-muted leading-relaxed">
          One poster, three formats, live on the 6th. Copy stays short and leads with the offer.
        </p>
        <div className="relative mt-3 h-5">
          <span data-s="slash" className="caret text-fg-muted" style={{ opacity: 0 }}>
            /
          </span>
          <ul
            data-s="menu"
            className="absolute top-6 left-0 z-10 w-36 border border-border bg-surface-raised p-1 shadow-md"
            style={{ opacity: 0 }}
          >
            <span data-s="hl" className="absolute inset-x-1 top-1 h-6 bg-surface-hover" />
            {MENU.map((m, i) => (
              <li
                key={m.name}
                data-s={`item-${i}`}
                className="relative flex h-6 items-center gap-2 px-1.5"
              >
                <m.icon size={12} strokeWidth={1.5} absoluteStrokeWidth /> {m.name}
              </li>
            ))}
          </ul>
        </div>
        <div className="border-border border-t">
          {ROWS.map((r, i) => (
            <div
              key={r[0]}
              data-s={`row-${i}`}
              className={cn(
                "grid grid-cols-3 border-border border-x border-b",
                i === 0 && "text-fg-subtle",
              )}
            >
              {r.map((c) => (
                <span key={c} className="border-border border-r px-2 py-1 last:border-r-0">
                  {c}
                </span>
              ))}
            </div>
          ))}
        </div>
        <ul className="mt-4 grid gap-1.5 text-fg-muted">
          {TODO.map(([done, text]) => (
            <li key={text} className="flex items-center gap-2">
              <span
                className={cn(
                  "grid size-3.5 place-items-center border",
                  done ? "border-fg bg-fg text-bg" : "border-border-strong",
                )}
              >
                {done && <Check size={10} strokeWidth={2} absoluteStrokeWidth />}
              </span>
              <span className={cn(done && "line-through")}>{text}</span>
            </li>
          ))}
        </ul>
      </div>
      {you}
    </div>
  );
}
