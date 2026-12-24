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
  const cards = starters.some((s) => s.picture);
  return (
    <div className="flex flex-col gap-6 pt-3">
      <div className="flex flex-col gap-3">
        <Mascot mood="idle" size={44} />
        <div className="space-y-1">
          <h3 className="text-balance font-medium text-xl tracking-tight">{greeting}</h3>
          <p className="text-fg-muted text-sm">{sub}</p>
        </div>
      </div>
      <ul className={cn("grid", cards ? "grid-cols-2 gap-x-2 gap-y-3" : "-mx-2 gap-0.5")}>
        {starters.map((s, i) => (
          <motion.li
            key={s.title}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.04 * i, duration: 0.22 }}
          >
            <button
              type="button"
              onClick={s.onPick}
              className={cn(
                "group flex w-full text-left focus-visible:outline-2 focus-visible:outline-ring",
                cards
                  ? "flex-col gap-2 rounded-[10px] focus-visible:outline-offset-2"
                  : "min-h-12 items-center gap-3 rounded-[10px] px-2 py-1.5 transition-colors hover:bg-surface-hover active:bg-surface-active",
              )}
            >
              {s.picture ? (
                // the piece stands in its window and rises a little when pointed at
                <span className="flex h-28 w-full justify-center overflow-hidden rounded-[10px] bg-surface-hover pt-3 transition-colors group-hover:bg-surface-active">
                  <img
                    src={s.picture}
                    alt=""
                    className="h-fit w-24 rounded-t-[4px] transition-transform duration-(--duration-slow) ease-out group-hover:-translate-y-1.5 motion-reduce:transition-none"
                  />
                </span>
              ) : (
                <span className="grid size-9 shrink-0 place-items-center rounded-[8px] border border-border text-fg-muted transition-colors group-hover:border-border-strong group-hover:text-fg">
                  {s.icon}
                </span>
              )}
              <span className="min-w-0 flex-1">
                <span className="block text-pretty text-sm leading-snug">{s.title}</span>
                {s.note && <span className="block truncate text-fg-muted text-xs">{s.note}</span>}
              </span>
            </button>
          </motion.li>
        ))}
      </ul>
    </div>
  );
}
