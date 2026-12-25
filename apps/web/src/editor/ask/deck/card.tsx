"use client";

import { type DeckLook, MAX_SLIDES } from "@arture/ai-client";
import { Button } from "@arture/ui";
import { CardAction, enter, Response, Shimmer } from "@arture/ui/agent";
import { Plus, X } from "lucide-react";
import { motion } from "motion/react";
import { type ReactNode, useEffect, useRef, useSyncExternalStore } from "react";
import { explain } from "../explain";
import { lastWord } from "./last-word";
import type { DeckPlan } from "./plan";
import { MadeRow, PlanRow } from "./row";
import type { Studio } from "./studio";

export type Deck = {
  plan: DeckPlan;
  // the page of each slide, once they are made
  pages?: string[];
};

const quiet =
  "grid size-7 shrink-0 place-items-center rounded-[6px] text-fg-muted transition-colors hover:bg-surface-hover hover:text-fg focus-visible:outline-2 focus-visible:outline-ring active:bg-surface-active";

// colours and typefaces of the deck, with a way to others
function LookRow({
  look,
  busy,
  onOther,
}: {
  look?: DeckLook | undefined;
  busy: boolean;
  onOther?: (() => void) | undefined;
}) {
  if (!look)
    return (
      <div className="px-3 py-2.5 text-xs">
        <Shimmer>Choosing colours and type</Shimmer>
      </div>
    );
  const { colours } = look;
  return (
    <div className="flex items-center gap-2.5 py-2 pr-1.5 pl-3">
      <span
        aria-hidden
        className="flex h-7 w-16 shrink-0 overflow-hidden rounded-[4px] ring-1 ring-border"
      >
        {(["ground", "second", "accent", "support"] as const).map((role) => (
          <span
            key={role}
            className={role === "ground" ? "flex-2" : "flex-1"}
            style={{ background: colours[role] }}
          />
        ))}
      </span>
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm">{look.name}</p>
        <p className="truncate text-fg-muted text-xs">
          {look.display === look.text ? look.text : `${look.display} and ${look.text}`}
        </p>
      </div>
      {onOther &&
        (busy ? (
          <Shimmer className="pr-2 text-xs">Looking</Shimmer>
        ) : (
          <CardAction onClick={onOther}>Another look</CardAction>
        ))}
    </div>
  );
}

// the outline of a deck to go over before anything is drawn, and the slides as they get done
export function DeckCard({
  deck: { plan, pages },
  studio,
  there,
  back,
  onMake,
  onAgain,
  onShow,
  onClose,
}: {
  deck: Deck;
  studio: Studio;
  // whether a page has something on it
  there: (page: string | undefined) => boolean;
  // the way back to before this deck
  back: ReactNode;
  onMake: () => void;
  onAgain: (i: number) => void;
  onShow: (page: string) => void;
  onClose: () => void;
}) {
  const p = useSyncExternalStore(plan.subscribe, plan.get, plan.get);
  const work = useSyncExternalStore(studio.work.subscribe, studio.work.get, studio.work.get);
  const list = useRef<HTMLOListElement>(null);
  const added = useRef<string>(undefined);
  // a new row is there to be written in
  useEffect(() => {
    const id = added.current;
    added.current = undefined;
    if (id) list.current?.querySelector<HTMLElement>(`[data-row="${id}"] textarea`)?.focus();
  });
  const states = pages?.map((id) => work.get(id)?.state) ?? [];
  const busy = states.some((s) => s === "waiting" || s === "drawing");
  const ready =
    pages?.filter((id, i) => there(id) && (!states[i] || states[i] === "done")).length ?? 0;
  const failed = p.error && explain(p.error);
  const n = p.slides.length;
  const count = `${n} slide${n === 1 ? "" : "s"}`;
  const about = pages
    ? busy
      ? `${ready} of ${count} ready`
      : ready === n
        ? count
        : `${ready} of ${count} made`
    : p.writing
      ? "Writing the outline"
      : `${count}. Change anything, then make them.`;
  return (
    <motion.section {...enter} aria-label="Deck" className="flex flex-col gap-2.5">
      <div className="overflow-hidden rounded-[12px] border border-border bg-surface-raised">
        <header className="flex items-center gap-1 py-2 pr-1.5 pl-3">
          <div className="min-w-0 flex-1">
            <h3 className="truncate font-medium text-sm">{p.title || "Your deck"}</h3>
            <p className="truncate text-fg-muted text-xs tabular-nums" role="status">
              <Shimmer active={p.writing || busy}>{about}</Shimmer>
            </p>
          </div>
          {pages ? (
            !busy && back
          ) : (
            <button
              type="button"
              aria-label="Close the outline"
              onClick={onClose}
              className={quiet}
            >
              <X size={14} strokeWidth={1.5} />
            </button>
          )}
        </header>
        {!pages && (
          <div className="border-border border-t">
            <LookRow look={p.look} busy={p.looking} onOther={plan.restyle} />
          </div>
        )}
        <ol ref={list} aria-label="Slides" className="border-border border-t">
          {p.slides.map((s, i) =>
            pages ? (
              <MadeRow
                key={s.id}
                n={i + 1}
                title={s.title}
                work={work.get(pages[i] ?? "")}
                there={there(pages[i])}
                onShow={() => pages[i] && onShow(pages[i])}
                onAgain={() => onAgain(i)}
              />
            ) : (
              <PlanRow
                key={s.id}
                slide={s}
                n={i + 1}
                of={n}
                locked={p.writing}
                onChange={(x) => plan.edit(i, x)}
                onMove={(from, to) => plan.move(from - 1, to - 1)}
                onRemove={() => plan.remove(i)}
              />
            ),
          )}
        </ol>
        {failed && (
          <div
            role="alert"
            className="flex items-center gap-2 border-border border-t py-1 pr-1.5 pl-3 text-sm"
          >
            <span className="flex-1">{failed.text}</span>
            {failed.retry && <CardAction onClick={() => void plan.again()}>Try again</CardAction>}
          </div>
        )}
        {!pages && !p.writing && n > 0 && (
          <footer className="flex items-center gap-1 border-border border-t p-1.5">
            <Button
              variant="ghost"
              disabled={n >= MAX_SLIDES}
              onClick={() => {
                added.current = plan.add();
              }}
            >
              <Plus size={14} strokeWidth={1.5} />
              Add a slide
            </Button>
            <Button variant="primary" className="ml-auto" disabled={!p.look} onClick={onMake}>
              Make slides
            </Button>
          </footer>
        )}
        {pages && !busy && ready < n && (
          <footer className="flex border-border border-t p-1.5">
            <Button className="ml-auto" onClick={onMake}>
              {ready ? "Make the rest" : "Make slides"}
            </Button>
          </footer>
        )}
      </div>
      {pages && !busy && ready === n && (
        <Response streaming={false}>{lastWord(p, plan.said())}</Response>
      )}
    </motion.section>
  );
}
