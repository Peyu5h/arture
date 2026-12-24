"use client";

import { cn } from "@arture/ui";
import { ChevronDown, ChevronUp } from "lucide-react";
import { type PointerEvent, useEffect, useRef, useState } from "react";
import { slidesOf } from "../present/deck";
import type { Viewport } from "../viewport";

const KEY = "arture:notes";
const [MIN, MAX] = [56, 320];
const clamp = (h: number) => Math.round(Math.min(MAX, Math.max(MIN, h)));

function saved(): { h: number; closed: boolean } {
  const base = { h: 92, closed: false };
  try {
    return { ...base, ...JSON.parse(localStorage.getItem(KEY) ?? "{}") };
  } catch {
    return base;
  }
}

// one line while there is nothing to say; mount it anew for each slide
export function Notes({ vp, page }: { vp: Viewport; page: string }) {
  const [look, setLook] = useState(saved);
  const [focused, setFocused] = useState(false);
  const [draft, setDraft] = useState<string | null>(null);
  const pending = useRef<string | null>(null);
  const timer = useRef(0);
  const text = draft ?? slidesOf(vp.engine).find((s) => s.id === page)?.notes ?? "";
  const open = focused || (!!text && !look.closed);

  const write = useRef(() => {});
  write.current = () => {
    clearTimeout(timer.current);
    const notes = pending.current;
    pending.current = null;
    if (notes === null || !vp.engine.store.has(page)) return;
    vp.apply("Speaker notes", [{ op: "update", id: page, props: { notes: notes || null } }]);
    setDraft(null);
  };
  useEffect(() => () => write.current(), []);

  const keep = (next: Partial<typeof look>) => {
    const all = { ...look, ...next };
    setLook(all);
    localStorage.setItem(KEY, JSON.stringify(all));
  };
  const drag = (e: PointerEvent<HTMLElement>) => {
    const el = e.currentTarget;
    const from = e.clientY + look.h;
    el.setPointerCapture(e.pointerId);
    const move = (m: globalThis.PointerEvent) => keep({ h: clamp(from - m.clientY) });
    el.addEventListener("pointermove", move);
    el.addEventListener("lostpointercapture", () => el.removeEventListener("pointermove", move), {
      once: true,
    });
  };

  return (
    <section
      aria-label="Speaker notes"
      className="relative flex shrink-0 border-border border-t bg-surface"
      style={{ height: open ? look.h : 32 }}
    >
      {open && (
        // biome-ignore lint/a11y/useSemanticElements: a rule that can be dragged is a separator
        <div
          role="separator"
          aria-label="Resize notes"
          aria-orientation="horizontal"
          aria-valuemin={MIN}
          aria-valuemax={MAX}
          aria-valuenow={look.h}
          tabIndex={0}
          onPointerDown={drag}
          onKeyDown={(e) => {
            const by = { ArrowUp: 16, ArrowDown: -16 }[e.key];
            if (!by) return;
            e.preventDefault();
            e.stopPropagation();
            keep({ h: clamp(look.h + by) });
          }}
          className="absolute inset-x-0 -top-1 z-10 h-2 cursor-row-resize touch-none outline-none after:absolute after:inset-x-0 after:top-[3px] after:h-px after:transition-colors hover:after:bg-ring focus-visible:after:bg-ring"
        />
      )}
      <textarea
        aria-label="Speaker notes"
        placeholder="Add speaker notes"
        maxLength={5000}
        rows={1}
        value={text}
        onFocus={() => setFocused(true)}
        onBlur={() => {
          setFocused(false);
          write.current();
        }}
        onChange={(e) => {
          pending.current = e.target.value;
          setDraft(e.target.value);
          clearTimeout(timer.current);
          timer.current = window.setTimeout(() => write.current(), 700);
        }}
        onKeyDown={(e) => {
          if (e.key === "Escape") e.currentTarget.blur();
        }}
        className={cn(
          "size-full resize-none bg-transparent px-3 py-1.5 text-fg text-sm leading-5 outline-none placeholder:text-fg-subtle",
          text && "pr-10",
          !open && "cursor-text overflow-hidden",
        )}
      />
      {text && (
        <button
          type="button"
          aria-label={look.closed ? "Expand notes" : "Collapse notes"}
          aria-expanded={!look.closed}
          onPointerDown={(e) => e.preventDefault()}
          onClick={() => {
            (document.activeElement as HTMLElement | null)?.blur();
            keep({ closed: !look.closed });
          }}
          className="absolute top-1 right-2 grid size-6 place-items-center rounded-sm bg-surface text-fg-muted transition-colors hover:bg-surface-hover hover:text-fg focus-visible:outline-2 focus-visible:outline-ring"
        >
          {look.closed ? (
            <ChevronUp size={14} strokeWidth={1.5} />
          ) : (
            <ChevronDown size={14} strokeWidth={1.5} />
          )}
        </button>
      )}
    </section>
  );
}
