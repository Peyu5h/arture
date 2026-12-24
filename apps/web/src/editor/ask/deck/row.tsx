"use client";

import type { Slide } from "@arture/ai-client";
import { cn } from "@arture/ui";
import { DrawnCheck, Shimmer, Spinner } from "@arture/ui/agent";
import { ArrowDown, ArrowUp, X } from "lucide-react";
import { type KeyboardEvent, useState } from "react";
import { flushSync } from "react-dom";
import { explain } from "../explain";
import type { Planned } from "./plan";
import type { Work } from "./pool";

const DRAG = "application/x-arture-slide";
const ic = { size: 14, strokeWidth: 1.5 } as const;
const act =
  "grid h-5 w-6 place-items-center rounded-[6px] text-fg-muted transition-colors hover:bg-surface-hover hover:text-fg focus-visible:outline-2 focus-visible:outline-ring active:bg-surface-active disabled:pointer-events-none disabled:opacity-30";
const field =
  "field-sizing-content block w-full resize-none rounded-[4px] bg-transparent px-1 outline-none placeholder:text-fg-subtle hover:bg-surface-hover focus-visible:bg-surface focus-visible:ring-1 focus-visible:ring-ring read-only:pointer-events-none";
const place = "w-5 shrink-0 pt-0.5 text-right text-fg-subtle text-xs tabular-nums";

// one slide of an outline, in words that can be changed where they stand
export function PlanRow({
  slide,
  n,
  of,
  locked,
  onChange,
  onMove,
  onRemove,
}: {
  slide: Planned;
  n: number;
  of: number;
  // still being written
  locked: boolean;
  onChange: (p: Partial<Slide>) => void;
  onMove: (from: number, to: number) => void;
  onRemove: () => void;
}) {
  const [over, setOver] = useState(false);
  const change = (key: "title" | "message") => ({
    value: slide[key],
    readOnly: locked,
    rows: 1,
    onChange: (e: { target: { value: string } }) =>
      onChange({ [key]: e.target.value.replace(/\n/g, " ") }),
    // alt with an arrow moves the slide, and the cursor stays in it
    onKeyDown: (e: KeyboardEvent<HTMLElement>) => {
      const by = { ArrowUp: -1, ArrowDown: 1 }[e.key];
      if (!e.altKey || !by || locked) return;
      e.preventDefault();
      const { currentTarget } = e;
      flushSync(() => onMove(n, n + by));
      currentTarget.focus();
    },
  });
  return (
    <li
      data-row={slide.id}
      onDragOver={(e) => {
        if (locked || !e.dataTransfer.types.includes(DRAG)) return;
        e.preventDefault();
        setOver(true);
      }}
      onDragLeave={() => setOver(false)}
      onDrop={(e) => {
        setOver(false);
        const from = Number(e.dataTransfer.getData(DRAG));
        if (from) onMove(from, n);
      }}
      className={cn(
        "group flex gap-1.5 border-border border-t py-2 pr-1.5 pl-2 first:border-t-0",
        over && "bg-surface-hover",
      )}
    >
      <button
        type="button"
        // the keyboard has the arrows on the right
        tabIndex={-1}
        aria-hidden
        draggable={!locked}
        onDragStart={(e) => e.dataTransfer.setData(DRAG, `${n}`)}
        className={cn(place, "self-start", !locked && "cursor-grab")}
      >
        {n}
      </button>
      <div className="min-w-0 flex-1">
        <textarea
          aria-label={`Title of slide ${n}`}
          placeholder="What this slide says"
          {...change("title")}
          className={cn(field, "font-medium text-sm leading-snug")}
        />
        <textarea
          aria-label={`Message of slide ${n}`}
          placeholder={locked ? "" : "What proves it"}
          {...change("message")}
          className={cn(field, "text-fg-muted text-xs leading-normal", !slide.message && "h-5")}
        />
        {slide.sample && <p className="px-1 pt-0.5 text-fg-subtle text-xs">Example figures</p>}
      </div>
      {!locked && (
        <div className="flex shrink-0 flex-col opacity-0 transition-opacity focus-within:opacity-100 group-hover:opacity-100 pointer-coarse:opacity-100">
          <button
            type="button"
            className={act}
            aria-label={`Move slide ${n} up`}
            disabled={n === 1}
            onClick={() => onMove(n, n - 1)}
          >
            <ArrowUp {...ic} />
          </button>
          <button
            type="button"
            className={act}
            aria-label={`Move slide ${n} down`}
            disabled={n === of}
            onClick={() => onMove(n, n + 1)}
          >
            <ArrowDown {...ic} />
          </button>
          <button
            type="button"
            className={act}
            aria-label={`Remove slide ${n}`}
            disabled={of < 2}
            onClick={onRemove}
          >
            <X {...ic} />
          </button>
        </div>
      )}
    </li>
  );
}

// the same slide once it is on its way to a page
export function MadeRow({
  n,
  title,
  work,
  there,
  onShow,
  onAgain,
}: {
  n: number;
  title: string;
  work: Work | undefined;
  // it has a page with something on it
  there: boolean;
  onShow: () => void;
  onAgain: () => void;
}) {
  // one that was undone is as good as never drawn
  const state = work && (work.state !== "done" || there) ? work.state : there ? "done" : "waiting";
  const failed = state === "failed" && explain(work?.error ?? {});
  return (
    <li className="relative flex min-h-9 items-center gap-2 border-border border-t py-1.5 pr-2 pl-2 first:border-t-0">
      <span className={cn(place, "pt-0")}>{n}</span>
      <div className="min-w-0 flex-1">
        <button
          type="button"
          onClick={onShow}
          disabled={!there && !work}
          className="block w-full truncate text-left text-sm after:absolute after:inset-0 hover:text-fg focus-visible:outline-none focus-visible:after:outline-2 focus-visible:after:outline-ring focus-visible:after:-outline-offset-2 disabled:text-fg-subtle"
        >
          {title}
        </button>
        {state === "drawing" && (
          <Shimmer className="block truncate text-xs">{work?.doing ?? "Thinking"}</Shimmer>
        )}
        {failed && <p className="text-fg-muted text-xs">{failed.text}</p>}
      </div>
      {state === "drawing" && <Spinner className="size-3.5" />}
      {state === "done" && <DrawnCheck className="size-3 text-fg-muted" />}
      {failed && (
        <button
          type="button"
          aria-label={`Try slide ${n} again`}
          onClick={onAgain}
          className="relative h-7 shrink-0 rounded-[6px] px-2 text-xs transition-colors hover:bg-surface-hover focus-visible:outline-2 focus-visible:outline-ring active:bg-surface-active"
        >
          Try again
        </button>
      )}
    </li>
  );
}
