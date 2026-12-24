"use client";

import { motion } from "motion/react";
import { Mascot } from "./mascot";

export type Starter = { title: string; prompt: string };

// an empty conversation: who is here, and three things worth asking for
export function Starters({
  greeting,
  sub,
  starters,
  onPick,
}: {
  greeting: string;
  sub: string;
  starters: Starter[];
  onPick: (prompt: string) => void;
}) {
  return (
    <div className="flex flex-col gap-5 pt-2">
      <div className="flex flex-col gap-3">
        <Mascot mood="idle" size={40} />
        <div>
          <p className="font-medium text-lg tracking-tight">{greeting}</p>
          <p className="text-fg-muted text-sm">{sub}</p>
        </div>
      </div>
      <ul className="divide-y divide-border border-border border-y">
        {starters.map((s, i) => (
          <motion.li
            key={s.title}
            initial={{ opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.05 * i, duration: 0.2 }}
          >
            <button
              type="button"
              onClick={() => onPick(s.prompt)}
              className="flex min-h-11 w-full items-center py-2 text-left text-fg-muted text-sm transition-[color,padding] duration-(--duration-base) hover:pl-1.5 hover:text-fg focus-visible:outline-2 focus-visible:outline-ring active:text-fg"
            >
              {s.title}
            </button>
          </motion.li>
        ))}
      </ul>
    </div>
  );
}
