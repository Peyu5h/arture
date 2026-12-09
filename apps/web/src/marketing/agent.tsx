"use client";

import { cn } from "@arture/ui";
import { useState } from "react";

const POINTS = [
  {
    title: "Every change is an operation",
    body: "The agent writes the same validated operations as your mouse and keyboard, so nothing it does is hidden.",
  },
  {
    title: "Proposals, not surprises",
    body: "Edits arrive as a list you review. Each one points at the layer it touches.",
  },
  {
    title: "One step to undo",
    body: "A whole agent run undoes in one step, and the edits you made meanwhile stay.",
  },
];

const PROPOSALS = [
  {
    verb: "Rewrite",
    target: "Title",
    detail: "Shorter, leads with the result",
    box: "agent-t-title",
  },
  {
    verb: "Restyle",
    target: "Chart",
    detail: "Brand blue, remove gridlines",
    box: "agent-t-chart",
  },
  {
    verb: "Replace",
    target: "Photo",
    detail: "Team photo from your uploads",
    box: "agent-t-photo",
  },
  { verb: "Align", target: "Footer", detail: "Snap to the 8 px grid", box: "agent-t-foot" },
];

export function Agent() {
  const [active, setActive] = useState(0);
  return (
    <section aria-labelledby="agent-title" className="border-border border-y bg-bg-subtle">
      <div id="agent" className="mx-auto grid max-w-6xl gap-12 px-6 py-24 lg:grid-cols-12">
        <div className="lg:col-span-5">
          <p className="font-mono text-fg-subtle text-xs">03 / Agent, in progress</p>
          <h2 id="agent-title" className="mt-4 text-balance font-semibold text-4xl">
            Agents that edit. <span className="font-display font-normal">You approve.</span>
          </h2>
          <ol className="mt-10 space-y-6">
            {POINTS.map((p, i) => (
              <li key={p.title} className="flex gap-3">
                <span className="w-8 shrink-0 font-mono text-fg-subtle text-xs leading-6 tabular-nums">
                  0{i + 1}
                </span>
                <div>
                  <p className="font-medium text-base">{p.title}</p>
                  <p className="mt-1 text-fg-muted">{p.body}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>

        <div className="grid gap-4 sm:grid-cols-5 lg:col-span-7">
          <div className="relative aspect-video overflow-hidden rounded-lg border border-border bg-canvas sm:col-span-3 sm:self-start">
            <div className="agent-slide">
              <span className="agent-title-bar" />
              <span className="agent-sub-bar" />
              <span className="agent-chart">
                {[40, 65, 50, 85, 70].map((h) => (
                  <span key={h} style={{ height: `${h}%` }} />
                ))}
              </span>
              <span className="agent-photo" />
              <span className="agent-foot" />
              {PROPOSALS.map((p, i) => (
                <span
                  key={p.box}
                  aria-hidden
                  className={cn("agent-target", p.box, i === active && "is-active")}
                />
              ))}
            </div>
          </div>
          <ul aria-label="Proposed edits" className="space-y-1.5 sm:col-span-2">
            {PROPOSALS.map((p, i) => (
              <li key={p.box}>
                <button
                  type="button"
                  onMouseEnter={() => setActive(i)}
                  onFocus={() => setActive(i)}
                  aria-pressed={i === active}
                  className={cn(
                    "w-full rounded-md border px-3 py-2 text-left text-xs transition-colors duration-(--duration-fast) focus-visible:outline-2 focus-visible:outline-ring",
                    i === active
                      ? "border-selection bg-surface-raised"
                      : "border-border bg-surface hover:border-border-strong",
                  )}
                >
                  <span className="font-medium">
                    {p.verb} <span className="text-fg-muted">{p.target}</span>
                  </span>
                  <span className="mt-0.5 block text-fg-muted">{p.detail}</span>
                </button>
              </li>
            ))}
            <li className="flex gap-1.5 pt-2">
              <span className="inline-flex h-7 items-center rounded-sm bg-accent px-2.5 font-medium text-accent-fg text-xs shadow-ctl-accent">
                Accept all
              </span>
              <span className="inline-flex h-7 items-center rounded-sm border border-border-strong bg-surface-raised px-2.5 text-xs shadow-ctl">
                Review one by one
              </span>
            </li>
          </ul>
        </div>
      </div>
    </section>
  );
}
