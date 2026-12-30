import type { Develop } from "@arture/photo";
import { cn } from "@arture/ui";
import { ChevronRight, RotateCcw } from "lucide-react";
import { type ReactNode, useState } from "react";
import type { Edit } from "./edit";

const KEY = "arture:photo-open";
// which groups are open, on this device
function opened(): string[] {
  try {
    const list = JSON.parse(localStorage.getItem(KEY) ?? "null");
    if (Array.isArray(list)) return list;
  } catch {}
  return ["Light", "Colour"];
}
// a group of settings that folds away; it says when something in it is set, and can take it back
export function Fold({
  title,
  keys,
  edit,
  children,
}: {
  title: string;
  keys: readonly (keyof Develop)[];
  edit: Edit;
  children: ReactNode;
}) {
  const [open, setOpen] = useState(() => opened().includes(title));
  const turn = () => {
    const rest = opened().filter((t) => t !== title);
    localStorage.setItem(KEY, JSON.stringify(open ? rest : [...rest, title]));
    setOpen(!open);
  };
  const used = keys.some((k) => edit.d[k] !== undefined);
  return (
    <section className="border-border border-b">
      <div className="flex h-9 items-center pr-1.5 hover:bg-surface-hover">
        <button
          type="button"
          aria-expanded={open}
          onClick={turn}
          className="flex h-full min-w-0 flex-1 items-center gap-1.5 pl-3 text-left font-medium text-xs focus-visible:outline-2 focus-visible:outline-ring focus-visible:-outline-offset-2"
        >
          <ChevronRight
            size={12}
            strokeWidth={1.5}
            aria-hidden
            className={cn("transition-transform duration-(--duration-fast)", open && "rotate-90")}
          />
          {title}
          {used && <span className="size-1 rounded-full bg-fg" title="Changed" />}
        </button>
        {used && (
          <button
            type="button"
            aria-label={`Reset ${title.toLowerCase()}`}
            title="Reset"
            onClick={() => edit.set(Object.fromEntries(keys.map((k) => [k, undefined])))}
            className="grid size-6 place-items-center rounded-xs text-fg-muted hover:bg-surface-active hover:text-fg focus-visible:outline-2 focus-visible:outline-ring"
          >
            <RotateCcw size={12} strokeWidth={1.5} aria-hidden />
          </button>
        )}
      </div>
      {open && <div className="space-y-1 px-3 pb-3">{children}</div>}
    </section>
  );
}
