"use client";

import { ContextChip, PromptInput } from "@arture/ui/agent";
import { Layers } from "lucide-react";
import { AnimatePresence } from "motion/react";
import { type RefObject, useLayoutEffect, useRef, useState } from "react";
import { takeAsk } from "@/lib/first-ask";
import { AskEmpty } from "./ask/ask-empty";
import { DockHeader, Loading } from "./ask/dock-chrome";
import type { Start } from "./start";

// what was tapped or typed before the agent's own panel was here (ask-live.tsx)
export type Early = {
  tap?: string;
  text?: string;
  send?: boolean;
  caret?: boolean;
  // the end of a press or of a word being composed; nothing changes places during either
  held?: Promise<void>;
};

// the panel as it opens, in the first html; the real one takes its place without a change
export function AskShell({
  docId,
  start,
  early,
  focus,
  onTouch,
  onClose,
}: {
  docId: string;
  start: Start;
  early: RefObject<Early>;
  focus: number;
  // someone is about to use it
  onTouch: () => void;
  onClose: () => void;
}) {
  const [text, setText] = useState("");
  const [asked, setAsked] = useState(false);
  const note = (e: Early) => {
    Object.assign(early.current, e);
    if (e.tap || e.send) setAsked(true);
  };
  const hold = (...ends: string[]) =>
    note({
      held: new Promise((done) => {
        for (const end of ends)
          window.addEventListener(end, () => setTimeout(done, 60), { once: true });
      }),
    });
  const pick = () => {};

  // what was asked on the dashboard, or typed or tapped in the html before react was here;
  // start.ts kept the tap
  const root = useRef<HTMLElement>(null);
  // biome-ignore lint/correctness/useExhaustiveDependencies: once, on waking up
  useLayoutEffect(() => {
    const ask = takeAsk(docId);
    if (ask) {
      setText(ask);
      note({ text: ask, send: true });
      onTouch();
      return;
    }
    const box = root.current?.querySelector("textarea");
    const page = document.documentElement.dataset;
    const { tap } = page;
    delete page.tap;
    root.current?.querySelector("[data-asleep]")?.removeAttribute("data-asleep");
    const caret = !!box && box === document.activeElement;
    if (!box?.value && !tap && !caret) return;
    if (box?.value) setText(box.value);
    note({ caret, ...(box?.value && { text: box.value }), ...(tap && { tap }) });
    onTouch();
  }, []);
  return (
    <section
      ref={root}
      aria-label="Ask Arture"
      className="flex h-full min-h-0 flex-col"
      onPointerEnter={onTouch}
      onFocus={onTouch}
      onPointerDown={() => hold("pointerup", "pointercancel")}
      onCompositionStart={() => hold("compositionend")}
      onKeyDown={(e) => {
        if (e.key === "Escape") (e.target as HTMLElement).blur();
      }}
    >
      <DockHeader
        status={asked ? "Starting" : "Ready"}
        onClose={onClose}
        {...(start === "made" && { onStyles: () => note({ tap: "Try other styles" }) })}
      />
      <div
        data-asleep=""
        className="min-h-0 flex-1 overflow-y-auto px-3 pt-4 pb-5 in-data-[design=made]:invisible"
        onClickCapture={(e) => {
          const tap = (e.target as HTMLElement).closest("button")?.textContent;
          if (tap) note({ tap });
        }}
      >
        {start === "chat" ? (
          <Loading />
        ) : (
          // html cannot fade in, so the first ones are simply there
          <AnimatePresence initial={false}>
            <AskEmpty key="empty" blank={start === "new"} onPick={pick} onStyles={pick} />
          </AnimatePresence>
        )}
      </div>
      <PromptInput
        value={text}
        focus={focus}
        onChange={(t) => {
          setText(t);
          note({ text: t });
        }}
        onFocusChange={(caret) => note({ caret })}
        onSubmit={() => text.trim() && note({ send: true })}
        // one request at a time: the next one is for the panel that takes this one over
        readOnly={asked}
        disabled={asked || !text.trim()}
        placeholder="Describe a design or a change"
      >
        <ContextChip
          icon={<Layers size={13} strokeWidth={1.5} className="shrink-0" />}
          label="Whole page"
          title="Arture edits the whole page"
        />
      </PromptInput>
    </section>
  );
}
