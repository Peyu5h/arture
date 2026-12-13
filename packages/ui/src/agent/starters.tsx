"use client";

import { ArrowUpRight } from "lucide-react";
import { motion } from "motion/react";
import type { ReactNode } from "react";
import { Mascot } from "./mascot";

export type Starter = { title: string; prompt: string; icon: ReactNode };

// empty state at the top: mascot and one line, then a tight list of starters and quick commands
export function Starters({
  greeting,
  sub,
  starters,
  commands,
  onPick,
}: {
  greeting: string;
  sub: string;
  starters: Starter[];
  commands?: string[];
  onPick: (prompt: string) => void;
}) {
  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center gap-2.5">
        <Mascot mood="idle" size={34} />
        <div className="min-w-0">
          <p className="font-medium text-[14px] leading-tight">{greeting}</p>
          <p className="text-fg-muted text-xs">{sub}</p>
        </div>
      </div>
      <ul className="-mx-1">
        {starters.map((s, i) => (
          <motion.li
            key={s.title}
            initial={{ opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.03 * i, duration: 0.18 }}
          >
            <button
              type="button"
              onClick={() => onPick(s.prompt)}
              className="group flex h-8 w-full items-center gap-2 rounded-md px-1.5 text-left text-xs transition-colors duration-(--duration-fast) hover:bg-surface-hover focus-visible:outline-2 focus-visible:outline-ring active:bg-surface-active"
            >
              <span className="grid shrink-0 text-fg-subtle transition-colors group-hover:text-fg">
                {s.icon}
              </span>
              <span className="min-w-0 flex-1 truncate text-fg-muted group-hover:text-fg">
                {s.title}
              </span>
              <ArrowUpRight
                size={13}
                strokeWidth={1.5}
                className="shrink-0 text-fg-subtle opacity-0 transition-opacity group-hover:opacity-100"
              />
            </button>
          </motion.li>
        ))}
      </ul>
      {commands && (
        <div className="flex flex-wrap items-center gap-1">
          <span className="mr-0.5 text-2xs text-fg-subtle">Instant</span>
          {commands.map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => onPick(c)}
              className="h-5 rounded-sm bg-surface-hover px-1.5 font-mono text-2xs text-fg-muted transition-colors hover:bg-surface-active hover:text-fg focus-visible:outline-2 focus-visible:outline-ring"
            >
              {c}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
