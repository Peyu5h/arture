"use client";

import { motion } from "motion/react";
import type { ReactNode } from "react";
import { cn } from "../cn";
import { Mascot } from "./mascot";

// a picture makes it a card, an icon makes it a row
export type Starter = {
  title: string;
  note?: string;
  picture?: string;
  // the picture lies flat
  wide?: boolean;
  icon?: ReactNode;
  onPick: () => void;
};

// an empty conversation: who is here, and things worth asking for
export function Starters({
  greeting,
  sub,
  starters,
}: {
  greeting: string;
  sub: string;
  starters: Starter[];
}) {
  const cards = starters.filter((s) => s.picture);
  const rows = starters.filter((s) => !s.picture);
  return (
    <div className="flex flex-col gap-6 pt-3">
      <div className="flex flex-col gap-3">
        <Mascot mood="idle" size={44} />
        <div className="space-y-1">
          <h3 className="text-balance font-medium text-xl tracking-tight">{greeting}</h3>
          <p className="text-fg-muted text-sm">{sub}</p>
        </div>
      </div>
      {cards.length > 0 && (
        <ul className="grid grid-cols-2 gap-x-2 gap-y-3">
          {cards.map((s, i) => (
            <Rise key={s.title} i={i}>
              <button
                type="button"
                onClick={s.onPick}
                className="group flex w-full flex-col gap-2 rounded-[10px] text-left focus-visible:outline-2 focus-visible:outline-ring focus-visible:outline-offset-2"
              >
                {/* the piece stands in its window and rises a little when pointed at */}
                <span className="flex h-32 w-full justify-center overflow-hidden rounded-[10px] bg-surface-hover pt-3 transition-colors group-hover:bg-surface-active">
                  <img
                    src={s.picture}
                    alt=""
                    // the first row is on screen as the page opens
                    loading={i < 2 ? "eager" : "lazy"}
                    className={cn(
                      "h-fit rounded-[4px] transition-transform duration-(--duration-slow) ease-out group-hover:-translate-y-1.5 motion-reduce:transition-none",
                      s.wide ? "mt-3 w-4/5" : "w-24",
                    )}
                  />
                </span>
                <Words of={s} />
              </button>
            </Rise>
          ))}
        </ul>
      )}
      {rows.length > 0 && (
        <ul className="-mx-2 grid gap-0.5">
          {rows.map((s, i) => (
            <Rise key={s.title} i={cards.length + i}>
              <button
                type="button"
                onClick={s.onPick}
                className="group flex min-h-12 w-full items-center gap-3 rounded-[10px] px-2 py-1.5 text-left transition-colors hover:bg-surface-hover focus-visible:outline-2 focus-visible:outline-ring active:bg-surface-active"
              >
                <span className="grid size-9 shrink-0 place-items-center rounded-[8px] border border-border text-fg-muted transition-colors group-hover:border-border-strong group-hover:text-fg">
                  {s.icon}
                </span>
                <Words of={s} />
              </button>
            </Rise>
          ))}
        </ul>
      )}
    </div>
  );
}

const Rise = ({ i, children }: { i: number; children: ReactNode }) => (
  <motion.li
    initial={{ opacity: 0, y: 6 }}
    animate={{ opacity: 1, y: 0 }}
    transition={{ delay: 0.04 * i, duration: 0.22 }}
  >
    {children}
  </motion.li>
);

const Words = ({ of }: { of: Starter }) => (
  <span className="min-w-0 flex-1">
    <span className="block text-pretty text-sm leading-snug">{of.title}</span>
    {of.note && <span className="block truncate text-fg-muted text-xs">{of.note}</span>}
  </span>
);
