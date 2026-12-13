import { ArrowUpRight } from "lucide-react";
import { motion } from "motion/react";
import { Mascot } from "./mascot";

const IDEAS = [
  "Make a poster for a Diwali sale at my sweet shop",
  "Add a Tamil heading for our tiffin menu",
  "Add the price ₹199 under the title",
];

export function AskEmpty({ onPick }: { onPick: (text: string) => void }) {
  return (
    <div className="flex min-h-full flex-col justify-end gap-4">
      <div className="flex flex-col items-start gap-3">
        <Mascot mood="idle" size={52} />
        <div>
          <p className="font-medium text-base text-fg">What should we make?</p>
          <p className="mt-1 text-fg-muted text-xs leading-relaxed">
            Describe it and watch it land on the canvas. Select layers first to change just those;
            every change is one undo step.
          </p>
        </div>
      </div>
      <ul className="space-y-1">
        {IDEAS.map((i, n) => (
          <motion.li
            key={i}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.05 * n, duration: 0.2 }}
          >
            <button
              type="button"
              onClick={() => onPick(i)}
              className="group flex w-full items-center gap-2 rounded-md border border-border px-2.5 py-2 text-left text-fg-muted text-xs transition-colors duration-(--duration-fast) hover:border-border-strong hover:bg-surface-hover hover:text-fg focus-visible:outline-2 focus-visible:outline-ring active:bg-surface-active"
            >
              <span className="flex-1">{i}</span>
              <ArrowUpRight
                aria-hidden
                strokeWidth={1.5}
                className="size-3.5 shrink-0 text-fg-subtle transition-transform duration-(--duration-fast) group-hover:-translate-y-px group-hover:translate-x-px group-hover:text-fg"
              />
            </button>
          </motion.li>
        ))}
      </ul>
    </div>
  );
}
