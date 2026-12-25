"use client";

import {
  Button,
  cn,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Tooltip,
} from "@arture/ui";
import { ArrowRight, ArrowUp } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import type { Card } from "@/components/cards";
import { TemplateThumb } from "@/components/template-thumb";
import { wantsDeck } from "@/editor/ask/brief";
import { SHOWCASES } from "@/editor/ask/showcase";
import { docHref, type LocalDoc, localDocs, sizeLabel } from "@/lib/local-docs";
import { FORMATS, type Format, KINDS } from "@/lib/presets";
import { ago } from "./ago";

// the kinds with an editor of their own open it from the row under the prompt
const OWN: Partial<Record<(typeof KINDS)[number], Format>> = {
  Doc: FORMATS.find((f) => f.id === "doc")!,
  Video: FORMATS.find((f) => f.id === "video")!,
};
const SIZES = FORMATS.filter((f) => f.ready && f.w && f !== OWN.Video);
const SLIDE = FORMATS.find((f) => f.id === "slides")!;
// what arture makes from a line; the others open empty
const MADE = ["Design", "Slides"] as const;
const PLACEHOLDER = {
  Design: "Describe a design, for example a warm, minimal poster for a weekend sale",
  Slides: "Say what the slides are about, for example how a city can plant more trees",
};
const kind =
  "h-7 items-center rounded-sm text-xs transition-colors duration-(--duration-fast) focus-visible:outline-2 focus-visible:outline-ring";
const quiet = "text-fg-muted hover:bg-surface-hover hover:text-fg active:bg-surface-active";

export function Hero({
  last,
  ready,
  featured,
  onCreate,
  onAsk,
  onUse,
}: {
  last: LocalDoc | undefined;
  ready: boolean;
  featured: Card;
  onCreate: (f: Format) => void;
  onAsk: (w: number, h: number, text: string) => void;
  onUse: (t: Card) => void;
}) {
  const [prompt, setPrompt] = useState("");
  const [making, setMaking] = useState<(typeof MADE)[number]>("Design");
  const [size, setSize] = useState(SIZES[0]!);
  const input = useRef<HTMLTextAreaElement>(null);
  useEffect(() => {
    const q = new URLSearchParams(location.search).get("prompt")?.trim();
    if (!q) return;
    setPrompt(q.slice(0, 500));
    input.current?.focus();
    history.replaceState(null, "", location.pathname);
  }, []);

  return (
    <section className="grid items-stretch gap-8 lg:grid-cols-12">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          const t = prompt.trim();
          if (!t) return;
          const slides = making === "Slides";
          const { w, h } = slides ? SLIDE : size;
          onAsk(w!, h!, slides && !wantsDeck(t, true) ? `Slides: ${t}` : t);
        }}
        className="flex flex-col lg:col-span-7"
      >
        <p className="h-5 text-fg-muted text-sm">{ready ? greeting() : ""}</p>
        <h1 className="mt-1 font-semibold text-3xl tracking-tight">What are you making today?</h1>
        <div className="mt-5 rounded-lg border border-border-strong bg-surface-raised shadow-ctl transition-[border-color,box-shadow] duration-(--duration-fast) focus-within:border-ring focus-within:ring-3 focus-within:ring-ring/20">
          <textarea
            ref={input}
            aria-label="Describe what to make"
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                e.currentTarget.form?.requestSubmit();
              }
            }}
            rows={2}
            placeholder={PLACEHOLDER[making]}
            className="block min-h-20 w-full resize-none bg-transparent px-4 pt-3.5 text-base outline-none placeholder:text-fg-subtle"
          />
          <div className="flex items-center gap-1 px-2.5 pt-1 pb-2.5">
            {MADE.map((k) => (
              <button
                key={k}
                type="button"
                aria-pressed={k === making}
                onClick={() => {
                  setMaking(k);
                  input.current?.focus();
                }}
                className={cn(
                  kind,
                  "inline-flex px-2.5",
                  k === making ? "bg-highlight font-medium text-highlight-fg" : quiet,
                )}
              >
                {k}
              </button>
            ))}
            <span aria-hidden className="mx-1 hidden h-4 w-px bg-border sm:block" />
            {KINDS.slice(MADE.length).map((k) =>
              OWN[k] ? (
                <Tooltip key={k} label={`Start a new ${OWN[k].label.toLowerCase()}`}>
                  <button
                    type="button"
                    onClick={() => onCreate(OWN[k]!)}
                    className={cn(kind, quiet, "hidden px-2 sm:inline-flex")}
                  >
                    {k}
                  </button>
                </Tooltip>
              ) : (
                <Tooltip key={k} label={`${k} is on the way`}>
                  <span
                    aria-disabled
                    className="hidden h-7 cursor-default items-center rounded-sm px-2 text-fg-subtle text-xs opacity-70 sm:inline-flex"
                  >
                    {k}
                  </span>
                </Tooltip>
              ),
            )}
            <span className="ml-auto" />
            {making === "Design" && (
              <Select
                value={size.id}
                onValueChange={(v) => setSize(SIZES.find((s) => s.id === v)!)}
              >
                <SelectTrigger
                  aria-label="Size"
                  className="w-auto min-w-0 border-transparent bg-transparent text-fg-muted text-xs shadow-none hover:border-transparent hover:bg-surface-hover"
                >
                  <SelectValue />
                </SelectTrigger>
                <SelectContent align="end">
                  {SIZES.map((s) => (
                    <SelectItem key={s.id} value={s.id}>
                      {s.label} · {s.w}×{s.h}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
            <Tooltip label="Make it with Arture">
              <Button
                type="submit"
                variant="primary"
                size="icon"
                aria-label="Start"
                disabled={!prompt.trim()}
              >
                <ArrowUp size={14} strokeWidth={1.5} absoluteStrokeWidth />
              </Button>
            </Tooltip>
          </div>
        </div>
        <div className="mt-3 flex flex-wrap items-center gap-2">
          {SHOWCASES.slice(0, 4).map((s) => (
            <button
              key={s.id}
              type="button"
              onClick={() => {
                setPrompt(s.prompt);
                setMaking(s.wide ? "Slides" : "Design");
                input.current?.focus();
              }}
              className="h-7 rounded-sm border border-border px-2.5 text-fg-muted text-xs transition-colors duration-(--duration-fast) hover:border-border-strong hover:bg-surface-hover hover:text-fg focus-visible:outline-2 focus-visible:outline-ring"
            >
              {s.title}
            </button>
          ))}
        </div>
      </form>

      <div className="flex flex-col lg:col-span-5">
        <p className="flex h-5 items-center text-fg-muted text-sm">
          {last || !ready ? "Continue editing" : "Start from a template"}
        </p>
        <ContinueCard last={last} ready={ready} featured={featured} onUse={onUse} />
      </div>
    </section>
  );
}

function ContinueCard({
  last,
  ready,
  featured,
  onUse,
}: {
  last: LocalDoc | undefined;
  ready: boolean;
  featured: Card;
  onUse: (t: Card) => void;
}) {
  const thumb = last ? localDocs.thumb(last.id) : null;
  const shell =
    "group relative mt-1 flex min-h-64 flex-1 flex-col overflow-hidden rounded-lg border border-border bg-surface";
  if (!ready) return <div aria-busy className={cn(shell, "animate-pulse bg-surface-hover")} />;
  if (!last) return <Featured card={featured} shell={shell} onUse={onUse} />;
  return (
    <Link
      href={docHref(last)}
      className={cn(
        shell,
        "transition-[border-color,box-shadow] duration-(--duration-fast) hover:border-border-control focus-visible:outline-2 focus-visible:outline-ring focus-visible:outline-offset-2",
      )}
    >
      <div className="relative flex-1 bg-canvas">
        <div aria-hidden className="absolute inset-0 dot-grid" />
        {thumb && (
          <div className="absolute inset-5 flex items-center justify-center">
            {/* biome-ignore lint/performance/noImgElement: local data url thumbnail */}
            <img
              src={thumb}
              alt=""
              className="h-auto max-h-full w-auto max-w-full object-contain ring-1 ring-a-5 transition-transform duration-(--duration-slow) ease-(--ease-out) group-hover:scale-102"
            />
          </div>
        )}
      </div>
      <div className="flex items-center gap-3 border-border border-t px-4 py-3">
        <div className="min-w-0 flex-1">
          <p className="truncate font-medium text-sm">{last.title}</p>
          <p className="text-fg-subtle text-xs tabular-nums">
            {sizeLabel(last)} · edited {ago(last.updatedAt)}
          </p>
        </div>
        <span className="inline-flex h-7 items-center gap-1 rounded-sm bg-accent px-2.5 font-medium text-accent-fg text-sm shadow-ctl-accent transition-colors duration-(--duration-fast) group-hover:bg-accent-hover group-focus-visible:outline-2 group-focus-visible:outline-ring">
          Open <ArrowRight size={14} strokeWidth={1.5} absoluteStrokeWidth />
        </span>
      </div>
    </Link>
  );
}

function greeting() {
  const h = new Date().getHours();
  return h < 5
    ? "Working late"
    : h < 12
      ? "Good morning"
      : h < 18
        ? "Good afternoon"
        : "Good evening";
}

// first visit: a real, editable design instead of an empty slot
function Featured({ card, shell, onUse }: { card: Card; shell: string; onUse: (t: Card) => void }) {
  return (
    <button
      type="button"
      onClick={() => onUse(card)}
      className={cn(
        shell,
        "text-left transition-[border-color] duration-(--duration-fast) hover:border-border-control focus-visible:outline-2 focus-visible:outline-ring focus-visible:outline-offset-2",
      )}
    >
      <div className="relative flex-1 bg-canvas">
        <div aria-hidden className="absolute inset-0 dot-grid" />
        <div className="absolute inset-5 flex items-center justify-center">
          <TemplateThumb
            card={card}
            className="ring-1 ring-a-5 transition-transform duration-(--duration-slow) ease-(--ease-out) group-hover:scale-102"
          />
        </div>
      </div>
      <div className="flex items-center gap-3 border-border border-t px-4 py-3">
        <div className="min-w-0 flex-1">
          <p className="truncate font-medium text-sm">{card.title}</p>
          <p className="text-fg-subtle text-xs">Your drafts save on this device and wait here</p>
        </div>
        <span className="inline-flex h-7 items-center gap-1 rounded-sm border border-border-control px-2.5 font-medium text-sm transition-colors duration-(--duration-fast) group-hover:bg-surface-hover">
          Use template <ArrowRight size={14} strokeWidth={1.5} absoluteStrokeWidth />
        </span>
      </div>
    </button>
  );
}
