"use client";

import { DrawnCheck, Mascot, Shimmer, Spinner } from "@arture/ui/agent";
import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { useCallback, useRef, useState } from "react";
import { Pointer } from "../pointer";
import { Caption, Word } from "../scene";
import { useScript } from "../script";
import { docs } from "./docs";
import type { Flow, Status } from "./flow";
import { invite } from "./invite";
import { photo } from "./photo";
import { sheets } from "./sheets";
import { slides } from "./slides";
import { video } from "./video";

const FLOWS: Flow[] = [invite, slides, video, photo, docs, sheets];
const finished = (f: Flow): Status => ({ step: f.steps.length, mood: "happy", say: f.done });

const HABITS = [
  ["Asks first", "Names, dates, places and prices come from you. It never makes them up."],
  ["Uses the real tools", "Photos, cutouts, fonts, charts and cuts, the same ones you have."],
  ["Looks at its work", "It takes a picture of the page, finds what is off and moves it."],
  ["Easy to take back", "A whole answer is one undo, and every layer stays yours to edit."],
];

export function AgentsScene() {
  const [flow, setFlow] = useState<Flow>(invite);
  const [status, setStatus] = useState<Status>(() => finished(invite));
  // left alone it goes through every kind of work; a chosen one stays
  const chosen = useRef(false);
  const tabs = useRef<HTMLUListElement>(null);
  const show = useCallback((v: Partial<Status>) => setStatus((was) => ({ ...was, ...v })), []);
  const open = (f: Flow) => {
    setFlow(f);
    setStatus(finished(f));
    const list = tabs.current;
    const tab = list?.querySelector<HTMLElement>(`[data-flow="${f.id}"]`);
    if (list && tab) list.scrollTo({ left: tab.offsetLeft - 24, behavior: "smooth" });
  };
  const root = useScript(
    async (s) => {
      await flow.play(s, show);
      show(finished(flow));
      await s.wait(3);
      if (chosen.current) return;
      open(FLOWS[(FLOWS.indexOf(flow) + 1) % FLOWS.length]!);
      await s.wait(1);
    },
    { key: flow.id },
  );
  const busy = ["working", "looking", "thinking", "typing"].includes(status.mood);

  return (
    <section id="agents" aria-label="Agents" className="border-border border-t py-28">
      <div className="mx-auto flex max-w-360 flex-wrap items-end justify-between gap-8 px-6 md:px-10">
        <Word text="Agents" />
        <Caption n="03" word="Agents">
          One agent for every kind of file. It asks for what it needs, works where you can see it,
          then looks at the result and fixes what is off.
        </Caption>
      </div>
      <div className="mx-auto mt-14 max-w-360 md:px-10">
        <div className="flow">
          <ul ref={tabs} className="flow-tabs">
            {FLOWS.map((f) => {
              const on = f === flow;
              return (
                <li key={f.id} data-flow={f.id} data-on={on || undefined} className="flow-tab">
                  <button
                    type="button"
                    aria-pressed={on}
                    className="flow-tab-button"
                    onClick={() => {
                      chosen.current = true;
                      if (!on) open(f);
                    }}
                  >
                    <f.Icon size={16} strokeWidth={1.5} absoluteStrokeWidth className="shrink-0" />
                    {f.name}
                    {!f.make && <span className="font-mono text-2xs text-fg-subtle">Next</span>}
                  </button>
                  <div className="flow-more" inert={!on}>
                    <div className="min-h-0 overflow-hidden">
                      <p className="px-4 text-fg-muted text-sm">“{f.ask}”</p>
                      <ol className="space-y-2.5 px-4 pt-4 pb-5 text-sm">
                        {f.steps.map((step, i) => (
                          <li key={step} className="flex items-center gap-2.5">
                            {status.step > i ? (
                              <DrawnCheck className="size-3.5 shrink-0 text-success" />
                            ) : status.step === i ? (
                              <Spinner className="size-3.5 shrink-0 text-fg" />
                            ) : (
                              <span className="size-3.5 shrink-0 rounded-full border border-border-strong" />
                            )}
                            <span className={status.step >= i ? "text-fg" : "text-fg-subtle"}>
                              {step}
                            </span>
                          </li>
                        ))}
                      </ol>
                      {f.make && (
                        <Link
                          href={`/app?${new URLSearchParams({ make: f.make, prompt: f.ask })}`}
                          className="mb-5 ml-4 inline-flex items-center gap-1.5 border-border-strong border-b pb-0.5 text-fg text-sm transition-colors duration-(--duration-fast) hover:border-fg focus-visible:outline-2 focus-visible:outline-ring"
                        >
                          Try this one
                          <ArrowRight size={14} strokeWidth={1.5} absoluteStrokeWidth />
                        </Link>
                      )}
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>

          <div ref={root} role="img" aria-label={flow.alt} className="flow-stage">
            <header className="flex items-center gap-3 border-border border-b px-4 py-3 md:px-5">
              <Mascot
                mood={status.mood}
                held={flow.held}
                watch={() => root.current?.querySelector('[data-s="agent"]')}
                size={44}
                className="shrink-0"
              />
              <div className="min-w-0">
                <p className="truncate text-fg-muted text-xs lg:hidden">“{flow.ask}”</p>
                <p className="font-display text-xl leading-none max-lg:hidden">Arture</p>
                <Shimmer active={busy} className="mt-1 block truncate text-sm">
                  {status.say}
                </Shimmer>
              </div>
            </header>
            <div key={flow.id} className="flow-art">
              <flow.Art />
            </div>
            <span data-s="agent" className="studio-cursor" style={{ opacity: 0 }}>
              <Pointer label="Arture" agent />
            </span>
            <span data-s="you" className="studio-cursor" style={{ opacity: 0 }}>
              <Pointer label="You" />
            </span>
          </div>
        </div>
        <dl className="mt-10 grid gap-x-10 gap-y-7 max-md:px-6 sm:grid-cols-2 lg:grid-cols-4">
          {HABITS.map(([name, text]) => (
            <div key={name} className="border-border border-t pt-4">
              <dt className="font-medium text-fg text-sm">{name}</dt>
              <dd className="mt-1.5 text-pretty text-fg-muted text-sm leading-relaxed">{text}</dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}
