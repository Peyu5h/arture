import { ArrowUpRight } from "lucide-react";

const IDEAS = [
  "Make a poster for a Diwali sale at my sweet shop",
  "Add a Tamil heading for our tiffin menu",
  "Add the price ₹199 under the title",
];

export function AskEmpty({ onPick }: { onPick: (text: string) => void }) {
  return (
    <div className="flex min-h-full flex-col justify-end gap-3">
      <div>
        <p className="font-medium text-fg text-sm">Edit with Arture</p>
        <p className="mt-1 text-fg-muted text-xs">
          Describe a change and Arture edits this design. Every change is one undo step.
        </p>
      </div>
      <div>
        <p className="mb-1 text-2xs text-fg-subtle">Try</p>
        <ul className="divide-y divide-border rounded-md border border-border">
          {IDEAS.map((i) => (
            <li key={i}>
              <button
                type="button"
                onClick={() => onPick(i)}
                className="group flex w-full items-center gap-2 px-2.5 py-2 text-left text-fg-muted text-xs transition-colors duration-(--duration-fast) hover:bg-surface-hover hover:text-fg focus-visible:outline-2 focus-visible:outline-ring focus-visible:-outline-offset-2 active:bg-a-4"
              >
                <span className="flex-1">{i}</span>
                <ArrowUpRight
                  aria-hidden
                  strokeWidth={1.5}
                  className="size-3.5 shrink-0 text-fg-subtle group-hover:text-fg"
                />
              </button>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
