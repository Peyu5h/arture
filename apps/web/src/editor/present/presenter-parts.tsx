"use client";

import { Button, cn } from "@arture/ui";
import {
  AArrowDown,
  AArrowUp,
  ArrowLeft,
  ArrowRight,
  MonitorOff,
  Pause,
  Play,
  RotateCcw,
} from "lucide-react";
import { useState } from "react";
import { slidesOf, step } from "./deck";
import { Elapsed } from "./elapsed";
import { type Show, useShow } from "./show";

const ic = { strokeWidth: 1.5, absoluteStrokeWidth: true } as const;

export function Controls({ show }: { show: Show }) {
  const { at, black, clock, typed } = useShow(show);
  const slides = slidesOf(show.engine);
  const running = clock.since !== null;
  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
      <div className="flex items-center gap-2">
        <Button
          size="lg"
          aria-label="Previous slide"
          className="w-11 px-0"
          disabled={!step(slides, at, -1)}
          onClick={() => show.act("back")}
        >
          <ArrowLeft {...ic} />
        </Button>
        <span className="min-w-16 text-center text-base tabular-nums">
          {typed || slides.findIndex((s) => s.id === at) + 1} / {slides.length}
        </span>
        <Button
          size="lg"
          aria-label="Next slide"
          className="w-11 px-0"
          disabled={!step(slides, at, 1) && !black}
          onClick={() => show.act("next")}
        >
          <ArrowRight {...ic} />
        </Button>
        <Button
          size="lg"
          aria-pressed={black}
          title="B"
          variant={black ? "primary" : "secondary"}
          className="max-sm:w-11 max-sm:px-0"
          onClick={() => show.act("black")}
        >
          <MonitorOff {...ic} />
          <span className="max-sm:sr-only">Black screen</span>
        </Button>
      </div>
      <span className="flex-1" />
      <div className="flex items-center gap-1">
        <Elapsed
          clock={clock}
          className={cn("mr-2 text-2xl tabular-nums", !running && "text-fg-subtle")}
        />
        <Button
          variant="ghost"
          size="icon"
          className="size-9"
          aria-label={running ? "Pause the timer" : "Start the timer"}
          onClick={show.pause}
        >
          {running ? <Pause {...ic} /> : <Play {...ic} />}
        </Button>
        <Button
          variant="ghost"
          size="icon"
          className="size-9"
          aria-label="Reset the timer"
          onClick={show.restart}
        >
          <RotateCcw {...ic} />
        </Button>
      </div>
    </div>
  );
}

const KEY = "arture:presenter-text";
const SIZES = [16, 20, 24, 30, 38];

export function Notes({ text }: { text: string }) {
  const [size, setSize] = useState(() => {
    const was = SIZES.indexOf(Number(localStorage.getItem(KEY)));
    return was < 0 ? 1 : was;
  });
  const to = (i: number) => {
    setSize(i);
    localStorage.setItem(KEY, String(SIZES[i]));
  };
  return (
    <section aria-label="Notes" className="flex min-h-0 flex-1 flex-col border-border md:border-t">
      <header className="flex h-10 shrink-0 items-center gap-1 px-4 pt-1">
        <h2 className="flex-1 font-medium text-fg-muted text-xs">Notes</h2>
        <Button
          variant="ghost"
          size="icon"
          aria-label="Smaller notes"
          disabled={!size}
          onClick={() => to(size - 1)}
        >
          <AArrowDown {...ic} />
        </Button>
        <Button
          variant="ghost"
          size="icon"
          aria-label="Larger notes"
          disabled={size === SIZES.length - 1}
          onClick={() => to(size + 1)}
        >
          <AArrowUp {...ic} />
        </Button>
      </header>
      {/* a new slide starts its notes at the top */}
      <p
        key={text}
        style={{ fontSize: SIZES[size] }}
        className={cn(
          "min-h-0 flex-1 overflow-y-auto whitespace-pre-wrap break-words px-4 pt-1 pb-6 leading-normal",
          !text && "text-fg-subtle",
        )}
      >
        {text || "No notes for this slide"}
      </p>
    </section>
  );
}
